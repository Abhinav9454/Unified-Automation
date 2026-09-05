package com.unified.automation.dto.response;

public class JwtResponse {

    private String accessToken;
    private String refreshToken;
    private String tokenType;
    private long accessTokenExpiresInMs;
    private long refreshTokenExpiresInMs;
    private UserResponse user;

    public JwtResponse() {
    }

    public JwtResponse(String accessToken,
                       String refreshToken,
                       String tokenType,
                       long accessTokenExpiresInMs,
                       long refreshTokenExpiresInMs,
                       UserResponse user) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.tokenType = tokenType;
        this.accessTokenExpiresInMs = accessTokenExpiresInMs;
        this.refreshTokenExpiresInMs = refreshTokenExpiresInMs;
        this.user = user;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }

    public String getRefreshToken() {
        return refreshToken;
    }

    public void setRefreshToken(String refreshToken) {
        this.refreshToken = refreshToken;
    }

    public String getTokenType() {
        return tokenType;
    }

    public void setTokenType(String tokenType) {
        this.tokenType = tokenType;
    }

    public long getAccessTokenExpiresInMs() {
        return accessTokenExpiresInMs;
    }

    public void setAccessTokenExpiresInMs(long accessTokenExpiresInMs) {
        this.accessTokenExpiresInMs = accessTokenExpiresInMs;
    }

    public long getRefreshTokenExpiresInMs() {
        return refreshTokenExpiresInMs;
    }

    public void setRefreshTokenExpiresInMs(long refreshTokenExpiresInMs) {
        this.refreshTokenExpiresInMs = refreshTokenExpiresInMs;
    }

    public UserResponse getUser() {
        return user;
    }

    public void setUser(UserResponse user) {
        this.user = user;
    }
}
