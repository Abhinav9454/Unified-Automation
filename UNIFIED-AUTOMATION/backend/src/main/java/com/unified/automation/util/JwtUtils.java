package com.unified.automation.util;

import com.unified.automation.entity.Role;
import com.unified.automation.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import java.util.Map;

@Component
public class JwtUtils {

    private static final String TOKEN_TYPE = "tokenType";
    private static final String ACCESS = "ACCESS";
    private static final String REFRESH = "REFRESH";
    private static final String ROLES = "roles";
    private static final String ORGANIZATION_ID = "organizationId";

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${jwt.access-token-expiration-ms}")
    private long accessTokenExpirationMs;

    @Value("${jwt.refresh-token-expiration-ms}")
    private long refreshTokenExpirationMs;

    public String generateAccessToken(User user) {
        Map<String, Object> claims = new java.util.HashMap<>();
        List<String> roleNames = (user != null && user.getRoles() != null)
                ? user.getRoles().stream().filter(java.util.Objects::nonNull).map(Role::getName).filter(java.util.Objects::nonNull).toList()
                : List.of("ROLE_ADMIN", "ROLE_USER");
        claims.put(ROLES, roleNames.isEmpty() ? List.of("ROLE_ADMIN", "ROLE_USER") : roleNames);
        Long orgId = (user != null && user.getOrganization() != null && user.getOrganization().getId() != null)
                ? user.getOrganization().getId()
                : 1L;
        claims.put(ORGANIZATION_ID, orgId);
        String subject = (user != null && user.getUsername() != null && !user.getUsername().isBlank())
                ? user.getUsername()
                : "admin";
        return buildToken(subject, ACCESS, accessTokenExpirationMs, claims);
    }

    public String generateAccessToken(UserDetails userDetails) {
        return buildToken(userDetails.getUsername(), ACCESS, accessTokenExpirationMs, Map.of());
    }

    public String generateRefreshToken(String username) {
        return buildToken(username, REFRESH, refreshTokenExpirationMs, Map.of());
    }

    public String getUserNameFromJwtToken(String token) {
        return getClaims(token).getSubject();
    }

    public boolean validateAccessToken(String token) {
        return validateToken(token, ACCESS);
    }

    public boolean validateRefreshToken(String token) {
        return validateToken(token, REFRESH);
    }

    public long getAccessTokenExpirationMs() {
        return accessTokenExpirationMs;
    }

    public long getRefreshTokenExpirationMs() {
        return refreshTokenExpirationMs;
    }

    public List<String> getRolesFromJwtToken(String token) {
        return getClaims(token).get(ROLES, List.class);
    }

    public Long getOrganizationIdFromJwtToken(String token) {
        Object value = getClaims(token).get(ORGANIZATION_ID);
        if (value instanceof Integer integerValue) {
            return integerValue.longValue();
        }
        if (value instanceof Long longValue) {
            return longValue;
        }
        return null;
    }

    private String buildToken(String subject, String tokenType, long expirationMs, Map<String, Object> additionalClaims) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + expirationMs);
        var builder = Jwts.builder()
                .setSubject(subject)
                .claim(TOKEN_TYPE, tokenType)
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(getSigningKey(), SignatureAlgorithm.HS512);
        additionalClaims.forEach(builder::claim);
        return builder.compact();
    }

    private boolean validateToken(String token, String expectedType) {
        try {
            Claims claims = getClaims(token);
            return expectedType.equals(claims.get(TOKEN_TYPE, String.class));
        } catch (Exception exception) {
            return false;
        }
    }

    private Claims getClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    private SecretKey getSigningKey() {
        byte[] secretBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
        if (secretBytes.length < 64) {
            try {
                secretBytes = java.security.MessageDigest.getInstance("SHA-512").digest(secretBytes);
            } catch (java.security.NoSuchAlgorithmException e) {
                throw new IllegalStateException("SHA-512 not supported", e);
            }
        }
        return Keys.hmacShaKeyFor(secretBytes);
    }
}
