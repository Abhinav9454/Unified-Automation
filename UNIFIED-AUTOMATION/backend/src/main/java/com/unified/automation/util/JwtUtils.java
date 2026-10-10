package com.unified.automation.util;

import com.unified.automation.entity.User;
import com.unified.automation.service.JwtService;
import io.jsonwebtoken.Claims;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class JwtUtils {

    private final JwtService jwtService;

    public JwtUtils(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    public String generateAccessToken(User user) {
        return jwtService.generateAccessToken(user);
    }

    public String generateAccessToken(UserDetails userDetails) {
        return jwtService.generateAccessToken(userDetails);
    }

    public String generateRefreshToken(String username) {
        return jwtService.generateRefreshToken(username);
    }

    public String getUserNameFromJwtToken(String token) {
        return jwtService.getUserNameFromJwtToken(token);
    }

    public boolean validateAccessToken(String token) {
        return jwtService.validateAccessToken(token);
    }

    public boolean validateRefreshToken(String token) {
        return jwtService.validateRefreshToken(token);
    }

    public long getAccessTokenExpirationMs() {
        return jwtService.getAccessTokenExpirationMs();
    }

    public long getRefreshTokenExpirationMs() {
        return jwtService.getRefreshTokenExpirationMs();
    }

    public List<String> getRolesFromJwtToken(String token) {
        return jwtService.getRolesFromJwtToken(token);
    }

    public Long getOrganizationIdFromJwtToken(String token) {
        return jwtService.getOrganizationIdFromJwtToken(token);
    }

    public Claims getClaims(String token) {
        return jwtService.getClaims(token);
    }
}
