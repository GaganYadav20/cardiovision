package com.cardiovision.api.repository;

import com.cardiovision.api.entity.Profile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface ProfileRepository extends JpaRepository<Profile, Long> {

    List<Profile> findByUserId(UUID userId);

    @Query("SELECT p FROM Profile p WHERE p.user.id = :userId " +
           "AND p.patientName = :patientName " +
           "AND ((p.dateOfBirth IS NULL AND :dateOfBirth IS NULL) OR p.dateOfBirth = :dateOfBirth) " +
           "AND ((p.gender IS NULL AND :gender IS NULL) OR p.gender = :gender)")
    List<Profile> findPatientDuplicates(@Param("userId") UUID userId,
                                        @Param("patientName") String patientName,
                                        @Param("dateOfBirth") LocalDate dateOfBirth,
                                        @Param("gender") String gender);
}
