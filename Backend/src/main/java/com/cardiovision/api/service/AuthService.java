package com.cardiovision.api.service;

import com.cardiovision.api.entity.OtpVerification;
import com.cardiovision.api.entity.Role;
import com.cardiovision.api.entity.User;
import com.cardiovision.api.repository.OtpVerificationRepository;
import com.cardiovision.api.repository.UserRepository;
import com.cardiovision.api.security.JwtTokenProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Random;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final OtpVerificationRepository otpRepository;
    private final JwtTokenProvider tokenProvider;

    public AuthService(UserRepository userRepository, OtpVerificationRepository otpRepository, 
                       JwtTokenProvider tokenProvider) {
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.tokenProvider = tokenProvider;
    }

    public void requestOtp(String identifier, String type) {
        String otp = generateOtp();
        OtpVerification.OtpType otpType = OtpVerification.OtpType.valueOf(type.toUpperCase());

        OtpVerification verification = OtpVerification.builder()
                .identifier(identifier)
                .otpCode(otp)
                .type(otpType)
                .expiresAt(LocalDateTime.now().plusMinutes(5)) // OTP expires in 5 minutes
                .isVerified(false)
                .build();

        otpRepository.save(verification);

        if (otpType == OtpVerification.OtpType.EMAIL) {
            sendEmailOtp(identifier, otp);
        } else if (otpType == OtpVerification.OtpType.MOBILE) {
            sendMobileOtp(identifier, otp);
        }
    }

    public String verifyOtp(String identifier, String otp) {
        Optional<OtpVerification> verificationOpt = otpRepository.findTopByIdentifierOrderByCreatedAtDesc(identifier);

        if (verificationOpt.isEmpty()) {
            throw new RuntimeException("No OTP request found for this identifier");
        }

        OtpVerification verification = verificationOpt.get();

        if (verification.isVerified()) {
            throw new RuntimeException("OTP has already been used");
        }

        if (verification.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("OTP has expired");
        }

        if (!verification.getOtpCode().equals(otp)) {
            throw new RuntimeException("Invalid OTP code");
        }

        // Mark OTP as verified
        verification.setVerified(true);
        otpRepository.save(verification);

        // Fetch or create user
        User user = userRepository.findByIdentifier(identifier).orElseGet(() -> {
            User newUser = User.builder()
                    .identifier(identifier)
                    .role(Role.PATIENT) // Default role
                    .build();
            return userRepository.save(newUser);
        });

        return tokenProvider.generateToken(user);
    }

    private String generateOtp() {
        Random random = new Random();
        int otp = 100000 + random.nextInt(900000);
        return String.valueOf(otp);
    }

    private void sendEmailOtp(String email, String otp) {
        // Mock email sending
        System.out.println("=========================================");
        System.out.println("MOCK EMAIL OTP SENT TO: " + email);
        System.out.println("OTP CODE: " + otp);
        System.out.println("=========================================");
    }

    private void sendMobileOtp(String phone, String otp) {
        // Here you would integrate with Twilio or MSG91
        // For now, we mock the SMS sending
        System.out.println("=========================================");
        System.out.println("MOCK SMS OTP SENT TO: " + phone);
        System.out.println("OTP CODE: " + otp);
        System.out.println("=========================================");
    }
}
