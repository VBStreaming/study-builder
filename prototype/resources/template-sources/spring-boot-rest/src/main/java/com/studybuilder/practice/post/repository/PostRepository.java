package com.studybuilder.practice.post.repository;

import com.studybuilder.practice.post.entity.Post;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostRepository extends JpaRepository<Post, Long> {
}
