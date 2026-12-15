package com.traveleasy.auth.dto;

import lombok.Data;

@Data
public class DeactivateAccountRequest {
    private String currentPassword;
    private String reason;
}
