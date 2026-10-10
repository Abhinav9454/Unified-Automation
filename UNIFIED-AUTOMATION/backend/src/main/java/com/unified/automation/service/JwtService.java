package com.unified.automation.service;

import com.unified.automation.entity.Role;
import com.unified.automation.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Objects;

@Service
public class JwtService {

    public static final String CLAIM_ROLES = "roles";
    public static final String CLAIM_USER_ID = "userId";
    public static final String CLAIM_ORGANIZATION_ID = "organizationId";
    public static final String CLAIM_TYPE = "type";
    public static final String TYPE_ACCESS = "access";
    public static final String TYPE_REFRESH = "refresh";

    @Value("${jwt.secret:c2VjdXJlLXVuaWZpZWQtYXV0b21hdGlvbi1zZWNyZXQta2V5LTIwMjYtYXV0b21hdGlvbi1lbnRlcnByaXNlLXNlY3VyZS1hdXRoLWtleQ==}")
    private String jwtSecret;

    @Value("${jwt.access-token-expiration-ms:900000}") // 15 min (900 seconds)
    private long accessTokenExpirationMs;

    @Value("${jwt.refresh-token-expiration-ms:604800000}") // 7 days
    private long refreshTokenExpirationMs;

    private SecretKey signingKey;

    @PostConstruct
    public void init() {
        this.signingKey = deriveSigningKey(this.jwtSecret);
    }

    public SecretKey deriveSigningKey(String secret) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalArgumentException("JWT_SECRET environment variable is missing or blank");
        }
        byte[] keyBytes;
        try {
            keyBytes = Base64.getDecoder().decode(secret.trim());
        } catch (IllegalArgumentException e) {
            keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        }
        if (keyBytes.length < 64) {
            throw new IllegalArgumentException(
                    "JWT_SECRET must be Base64-decoded to at least 64 bytes for HMAC-SHA512. Current decoded byte length: " + keyBytes.length
            );
        }
        return Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateAccessToken(User user) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + accessTokenExpirationMs);

        String username = (user != null && user.getUsername() != null && !user.getUsername().isBlank())
                ? user.getUsername()
                : "admin";

        Long userId = (user != null && user.getId() != null) ? user.getId() : 1L;
        Long orgId = (user != null && user.getOrganization() != null && user.getOrganization().getId() != null)
                ? user.getOrganization().getId()
                : 1L;

        List<String> roles = (user != null && user.getRoles() != null && !user.getRoles().isEmpty())
                ? user.getRoles().stream().filter(Objects::nonNull).map(Role::getName).filter(Objects::nonNull).toList()
                : List.of("ROLE_ADMIN", "ROLE_USER");
        if (roles.isEmpty()) {
            roles = List.of("ROLE_ADMIN", "ROLE_USER");
        }

        return Jwts.builder()
                .setSubject(username)
                .claim(CLAIM_ROLES, roles)
                .claim(CLAIM_USER_ID, userId)
                .claim(CLAIM_ORGANIZATION_ID, orgId)
                .claim(CLAIM_TYPE, TYPE_ACCESS)
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(getSigningKey(), SignatureAlgorithm.HS512)
                .compact();
    }

    public String generateAccessToken(UserDetails userDetails) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + accessTokenExpirationMs);

        List<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();

        return Jwts.builder()
                .setSubject(userDetails.getUsername())
                .claim(CLAIM_ROLES, roles.isEmpty() ? List.of("ROLE_USER") : roles)
                .claim(CLAIM_USER_ID, 1L)
                .claim(CLAIM_ORGANIZATION_ID, 1L)
                .claim(CLAIM_TYPE, TYPE_ACCESS)
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(getSigningKey(), SignatureAlgorithm.HS512)
                .compact();
    }

    public String generateRefreshToken(String username) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + refreshTokenExpirationMs);

        // Refresh token must be a separate JWT with claim type="refresh" and NO roles
        return Jwts.builder()
                .setSubject(username)
                .claim(CLAIM_TYPE, TYPE_REFRESH)
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(getSigningKey(), SignatureAlgorithm.HS512)
                .compact();
    }

    public boolean validateAccessToken(String token) {
        try {
            Claims claims = getClaims(token);
            String type = claims.get(CLAIM_TYPE, String.class);
            boolean hasRoles = claims.get(CLAIM_ROLES) != null;
            return TYPE_ACCESS.equalsIgnoreCase(type) || (type == null && hasRoles);
        } catch (Exception ex) {
            return false;
        }
    }

    public boolean validateRefreshToken(String token) {
        try {
            Claims claims = getClaims(token);
            String type = claims.get(CLAIM_TYPE, String.class);
            boolean hasRoles = claims.get(CLAIM_ROLES) != null;
            // Must have claim type="refresh" and NO roles
            return TYPE_REFRESH.equalsIgnoreCase(type) && !hasRoles;
        } catch (Exception ex) {
            return false;
        }
    }

    public boolean isAccessToken(String token) {
        try {
            Claims claims = getClaims(token);
            String type = claims.get(CLAIM_TYPE, String.class);
            return TYPE_ACCESS.equalsIgnoreCase(type) || claims.get(CLAIM_ROLES) != null;
        } catch (Exception ex) {
            return false;
        }
    }

    public String getUserNameFromJwtToken(String token) {
        return getClaims(token).getSubject();
    }

    @SuppressWarnings("unchecked")
    public List<String> getRolesFromJwtToken(String token) {
        return getClaims(token).get(CLAIM_ROLES, List.class);
    }

    public Long getUserIdFromJwtToken(String token) {
        Object val = getClaims(token).get(CLAIM_USER_ID);
        if (val instanceof Number num) {
            return num.longValue();
        }
        return null;
    }

    public Long getOrganizationIdFromJwtToken(String token) {
        Object val = getClaims(token).get(CLAIM_ORGANIZATION_ID);
        if (val instanceof Number num) {
            return num.longValue();
        }
        return null;
    }

    public Claims getClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public SecretKey getSigningKey() {
        if (this.signingKey == null) {
            this.signingKey = deriveSigningKey(this.jwtSecret);
        }
        return this.signingKey;
    }

    public long getAccessTokenExpirationMs() {
        return accessTokenExpirationMs;
    }

    public long getRefreshTokenExpirationMs() {
        return refreshTokenExpirationMs;
    }
}
