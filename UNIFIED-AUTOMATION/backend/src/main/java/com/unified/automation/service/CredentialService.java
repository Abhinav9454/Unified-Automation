package com.unified.automation.service;

import com.unified.automation.dto.request.CredentialCreateRequest;
import com.unified.automation.dto.response.CredentialResponse;
import com.unified.automation.entity.Credential;
import com.unified.automation.entity.User;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.CredentialRepository;
import com.unified.automation.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Transactional
public class CredentialService {

    private static final int IV_LENGTH = 12;
    private static final int TAG_LENGTH_BITS = 128;
    private static final Pattern SECRET_REFERENCE = Pattern.compile("\\{\\{secrets\\.([A-Za-z0-9_\\- .]+)}}");

    private final CredentialRepository credentialRepository;
    private final UserRepository userRepository;
    private final SecretKeySpec keySpec;
    private final SecureRandom secureRandom = new SecureRandom();

    public CredentialService(CredentialRepository credentialRepository,
                             UserRepository userRepository,
                             @Value("${vault.encryption-secret:${jwt.secret}}") String encryptionSecret) {
        this.credentialRepository = credentialRepository;
        this.userRepository = userRepository;
        this.keySpec = buildKey(encryptionSecret);
    }

    public List<CredentialResponse> getCredentials(String username) {
        User user = findUser(username);
        return credentialRepository.findByOrganizationIdOrderByCreatedAtDesc(user.getOrganization().getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public CredentialResponse createCredential(CredentialCreateRequest request, String username) {
        User user = findUser(username);
        Credential credential = new Credential();
        credential.setOrganization(user.getOrganization());
        credential.setCreatedBy(user);
        credential.setName(request.name());
        credential.setProvider(request.provider());
        credential.setSecretCiphertext(encrypt(request.secret()));
        credential.setActive(true);
        return toResponse(credentialRepository.save(credential));
    }

    public CredentialResponse revokeCredential(Long id, String username) {
        User user = findUser(username);
        Credential credential = credentialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Credential not found: " + id));
        if (!credential.getOrganization().getId().equals(user.getOrganization().getId())) {
            throw new ResourceNotFoundException("Credential not found: " + id);
        }
        credential.setActive(false);
        return toResponse(credentialRepository.save(credential));
    }

    public String resolveSecretReferences(String rawConfig, Long organizationId) {
        if (rawConfig == null || rawConfig.isBlank()) {
            return rawConfig;
        }
        Matcher matcher = SECRET_REFERENCE.matcher(rawConfig);
        StringBuffer resolved = new StringBuffer();
        while (matcher.find()) {
            String name = matcher.group(1).trim();
            Credential credential = credentialRepository.findByOrganizationIdAndNameAndActiveTrue(organizationId, name)
                    .orElseThrow(() -> new ResourceNotFoundException("Credential not found: " + name));
            matcher.appendReplacement(resolved, Matcher.quoteReplacement(decrypt(credential.getSecretCiphertext())));
        }
        matcher.appendTail(resolved);
        return resolved.toString();
    }

    public String encryptSecret(String plainText) {
        if (plainText == null || plainText.isBlank()) {
            return plainText;
        }
        return encrypt(plainText);
    }

    public String decryptSecret(String cipherText) {
        if (cipherText == null || cipherText.isBlank()) {
            return cipherText;
        }
        return decrypt(cipherText);
    }

    private String encrypt(String plainText) {
        try {
            byte[] iv = new byte[IV_LENGTH];
            secureRandom.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, keySpec, new GCMParameterSpec(TAG_LENGTH_BITS, iv));
            byte[] encrypted = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(iv) + ":" + Base64.getEncoder().encodeToString(encrypted);
        } catch (Exception exception) {
            throw new IllegalStateException("Credential encryption failed", exception);
        }
    }

    private String decrypt(String cipherText) {
        try {
            String[] parts = cipherText.split(":", 2);
            byte[] iv = Base64.getDecoder().decode(parts[0]);
            byte[] encrypted = Base64.getDecoder().decode(parts[1]);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, keySpec, new GCMParameterSpec(TAG_LENGTH_BITS, iv));
            return new String(cipher.doFinal(encrypted), StandardCharsets.UTF_8);
        } catch (Exception exception) {
            throw new IllegalStateException("Credential decryption failed", exception);
        }
    }

    private SecretKeySpec buildKey(String secret) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(secret.getBytes(StandardCharsets.UTF_8));
            return new SecretKeySpec(digest, "AES");
        } catch (Exception exception) {
            throw new IllegalStateException("AES key could not be initialized", exception);
        }
    }

    private String mask(String value) {
        int length = Math.max(8, value.length());
        return "enc_" + "*".repeat(length - 4) + value.substring(Math.max(0, value.length() - 4));
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private CredentialResponse toResponse(Credential credential) {
        return new CredentialResponse(
                credential.getId(),
                credential.getName(),
                credential.getProvider(),
                mask(credential.getSecretCiphertext()),
                credential.isActive(),
                credential.getCreatedAt(),
                credential.getUpdatedAt()
        );
    }
}
