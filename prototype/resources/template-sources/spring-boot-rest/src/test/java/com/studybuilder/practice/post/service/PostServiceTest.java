package com.studybuilder.practice.post.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.studybuilder.practice.post.dto.PostRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class PostServiceTest {
    @Autowired
    private PostService postService;

    @Test
    void createsAndListsPost() {
        postService.create(new PostRequest("테스트", "서비스 테스트"));
        assertThat(postService.findAll()).hasSize(1);
    }
}
