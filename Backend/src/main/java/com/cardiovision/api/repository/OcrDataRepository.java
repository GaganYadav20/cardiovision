package com.cardiovision.api.repository;
import com.cardiovision.api.entity.OcrData;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface OcrDataRepository extends JpaRepository<OcrData, Long> {
}
