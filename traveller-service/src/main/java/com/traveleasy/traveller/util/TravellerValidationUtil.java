package com.traveleasy.traveller.util;

import java.time.LocalDate;
import java.util.Locale;
import java.util.regex.Pattern;

public final class TravellerValidationUtil {

    private static final Pattern INDIAN_MOBILE_10_PATTERN = Pattern.compile("^[6-9]\\d{9}$");
    private static final Pattern PINCODE_PATTERN = Pattern.compile("^[1-9]\\d{5}$");
    private static final Pattern AADHAAR_PATTERN = Pattern.compile("^\\d{12}$");
    private static final Pattern PAN_PATTERN = Pattern.compile("^[A-Z]{5}[0-9]{4}[A-Z]$");
    private static final Pattern PASSPORT_PATTERN = Pattern.compile("^[A-PR-WY][0-9]{7}$");
    private static final Pattern DL_PATTERN = Pattern.compile("^[A-Z]{2}[0-9]{2}[0-9]{4}[0-9]{7}$");
    private static final Pattern VOTER_ID_PATTERN = Pattern.compile("^[A-Z]{3}[0-9]{7}$");

    private TravellerValidationUtil() {
    }

    public static String normalizeOptionalText(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public static void validateDateOfBirthNotFuture(LocalDate dob, String label) {
        if (dob != null && dob.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException(label + " cannot be in the future.");
        }
    }

    public static String canonicalizeGender(String raw) {
        String normalized = normalizeOptionalText(raw);
        if (normalized == null) {
            return null;
        }
        String upper = normalized.toUpperCase(Locale.ROOT).replace(' ', '_');
        return switch (upper) {
            case "MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY" -> upper;
            default -> throw new IllegalArgumentException("Gender must be Male, Female, Other, or Prefer not to say.");
        };
    }

    public static String validateAndNormalizeIndianMobile(String raw, String fieldLabel) {
        String normalized = normalizeOptionalText(raw);
        if (normalized == null) {
            return null;
        }
        String digits = normalized.replaceAll("[\\s\\-()]", "");
        if (digits.startsWith("+91")) {
            digits = digits.substring(3);
        } else if (digits.startsWith("91") && digits.length() == 12) {
            digits = digits.substring(2);
        } else if (digits.startsWith("0") && digits.length() == 11) {
            digits = digits.substring(1);
        }
        if (!INDIAN_MOBILE_10_PATTERN.matcher(digits).matches()) {
            throw new IllegalArgumentException(
                    fieldLabel + " must be a valid 10-digit Indian mobile number starting with 6-9."
            );
        }
        return "+91" + digits;
    }

    public static String validateAndNormalizePincode(String raw) {
        String normalized = normalizeOptionalText(raw);
        if (normalized == null) {
            return null;
        }
        if (!PINCODE_PATTERN.matcher(normalized).matches()) {
            throw new IllegalArgumentException("Pincode must be a valid 6-digit Indian postal code.");
        }
        return normalized;
    }

    public static String canonicalizeIdProofType(String raw) {
        String normalized = normalizeOptionalText(raw);
        if (normalized == null) {
            return null;
        }
        String upper = normalized.toUpperCase(Locale.ROOT)
                .replace('-', '_')
                .replaceAll("\\s+", "_");
        return switch (upper) {
            case "AADHAAR", "AADHAAR_CARD", "AADHAR", "AADHAR_CARD" -> "AADHAAR";
            case "PAN", "PAN_CARD" -> "PAN";
            case "PASSPORT" -> "PASSPORT";
            case "DRIVING_LICENCE", "DRIVING_LICENSE", "DL" -> "DRIVING_LICENCE";
            case "VOTER_ID", "VOTER", "EPIC" -> "VOTER_ID";
            default -> throw new IllegalArgumentException(
                    "Unsupported ID proof type. Allowed types: Aadhaar, PAN, Passport, Driving Licence, Voter ID."
            );
        };
    }

    public static String validateAndNormalizeIdProofNumber(String canonicalType, String rawNumber) {
        String normalized = normalizeOptionalText(rawNumber);
        if (normalized == null) {
            return null;
        }
        if (canonicalType == null) {
            throw new IllegalArgumentException("Please select an ID proof type before entering an ID proof number.");
        }
        String upper = normalized.toUpperCase(Locale.ROOT);
        return switch (canonicalType) {
            case "AADHAAR" -> {
                String digits = upper.replaceAll("[\\s\\-]", "");
                if (!AADHAAR_PATTERN.matcher(digits).matches() || "000000000000".equals(digits)) {
                    throw new IllegalArgumentException("Aadhaar number must be exactly 12 digits.");
                }
                yield digits;
            }
            case "PAN" -> {
                if (!PAN_PATTERN.matcher(upper).matches()) {
                    throw new IllegalArgumentException("PAN must match 10-character format (e.g., ABCDE1234F).");
                }
                yield upper;
            }
            case "PASSPORT" -> {
                String compact = upper.replaceAll("\\s+", "");
                if (!PASSPORT_PATTERN.matcher(compact).matches()) {
                    throw new IllegalArgumentException(
                            "Indian Passport number must be 1 uppercase letter (excluding Q, X, Z) followed by 7 digits (e.g., A1234567)."
                    );
                }
                yield compact;
            }
            case "DRIVING_LICENCE" -> {
                String compact = upper.replaceAll("[\\s\\-]", "");
                if (!DL_PATTERN.matcher(compact).matches()) {
                    throw new IllegalArgumentException(
                            "Driving Licence must match the 15-character Indian DL format (e.g., MH1220190012345)."
                    );
                }
                yield compact;
            }
            case "VOTER_ID" -> {
                String compact = upper.replaceAll("[\\s\\-]", "");
                if (!VOTER_ID_PATTERN.matcher(compact).matches()) {
                    throw new IllegalArgumentException("Voter ID (EPIC) must be 3 uppercase letters followed by 7 digits (e.g., ABC1234567).");
                }
                yield compact;
            }
            default -> throw new IllegalArgumentException("Unsupported ID proof type.");
        };
    }
}
