package com.studybuilder.practice.post.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PostRequest(
        @NotBlank(message = "제목은 비어 있을 수 없습니다.")
        @Size(max = 120, message = "제목은 120자 이하여야 합니다.")
        String title,
        @NotBlank(message = "내용은 비어 있을 수 없습니다.")
        String content
) {
}
