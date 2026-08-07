package com.cardiovision.api.service;

import com.cardiovision.api.dto.ProfileRequest;
import com.cardiovision.api.dto.ProfileResponse;
import com.cardiovision.api.entity.Profile;
import com.cardiovision.api.entity.User;
import com.cardiovision.api.exception.BadRequestException;
import com.cardiovision.api.exception.DuplicateResourceException;
import com.cardiovision.api.exception.ResourceNotFoundException;
import com.cardiovision.api.repository.ProfileRepository;
import com.cardiovision.api.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ProfileService {

    private final ProfileRepository profileRepository;
    private final UserRepository userRepository;

    public ProfileService(ProfileRepository profileRepository, UserRepository userRepository) {
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ProfileResponse> getAllProfiles() {
        return profileRepository.findAll().stream()
                .map(ProfileService::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProfileResponse> getProfilesByUser(UUID userId) {
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User not found with id: " + userId);
        }
        return profileRepository.findByUserId(userId).stream()
                .map(ProfileService::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile(Long id) {
        return toResponse(findProfile(id));
    }

    @Transactional
    public ProfileResponse createProfile(ProfileRequest request) {
        if (request.getUserId() == null) {
            throw new BadRequestException("User id is required");
        }
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + request.getUserId()));
        if (isDuplicate(null, request)) {
            throw new DuplicateResourceException(
                    "A profile with the same patient details already exists for this user");
        }
        Profile profile = new Profile();
        applyRequest(profile, request);
        profile.setUser(user);
        return toResponse(profileRepository.save(profile));
    }

    @Transactional
    public ProfileResponse updateProfile(Long id, ProfileRequest request) {
        Profile profile = findProfile(id);
        UUID targetUserId = request.getUserId() != null ? request.getUserId() : profile.getUser().getId();
        if (request.getUserId() != null && !request.getUserId().equals(profile.getUser().getId())) {
            User user = userRepository.findById(request.getUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + request.getUserId()));
            profile.setUser(user);
        }
        if (isDuplicate(id, targetUserId, request)) {
            throw new DuplicateResourceException(
                    "A profile with the same patient details already exists for this user");
        }
        applyRequest(profile, request);
        return toResponse(profileRepository.save(profile));
    }

    @Transactional
    public void deleteProfile(Long id) {
        profileRepository.delete(findProfile(id));
    }

    private Profile findProfile(Long id) {
        return profileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Profile not found with id: " + id));
    }

    private boolean isDuplicate(Long currentProfileId, UUID userId, ProfileRequest request) {
        List<Profile> matches = profileRepository.findPatientDuplicates(
                userId, request.getPatientName(), request.getDateOfBirth(), request.getGender());
        return matches.stream()
                .anyMatch(p -> currentProfileId == null || !p.getId().equals(currentProfileId));
    }

    private boolean isDuplicate(Long currentProfileId, ProfileRequest request) {
        if (request.getUserId() == null) {
            return false;
        }
        return isDuplicate(currentProfileId, request.getUserId(), request);
    }

    private void applyRequest(Profile profile, ProfileRequest request) {
        profile.setProfileName(request.getProfileName());
        profile.setPatientName(request.getPatientName());
        profile.setDateOfBirth(request.getDateOfBirth());
        profile.setGender(request.getGender());
        profile.setRelationship(request.getRelationship());
        profile.setNotes(request.getNotes());
    }

    public static ProfileResponse toResponse(Profile profile) {
        ProfileResponse response = new ProfileResponse();
        response.setId(profile.getId());
        response.setProfileName(profile.getProfileName());
        response.setPatientName(profile.getPatientName());
        response.setDateOfBirth(profile.getDateOfBirth());
        response.setGender(profile.getGender());
        response.setRelationship(profile.getRelationship());
        response.setNotes(profile.getNotes());
        response.setCreatedAt(profile.getCreatedAt());
        response.setUpdatedAt(profile.getUpdatedAt());
        return response;
    }
}
