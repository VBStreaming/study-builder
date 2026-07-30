package com.studybuilder.practice.post.service;

import com.studybuilder.practice.post.dto.PostRequest;
import com.studybuilder.practice.post.dto.PostResponse;
import com.studybuilder.practice.post.entity.Post;
import com.studybuilder.practice.post.exception.PostNotFoundException;
import com.studybuilder.practice.post.repository.PostRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class PostService {
    private final PostRepository postRepository;

    public PostService(PostRepository postRepository) {
        this.postRepository = postRepository;
    }

    public List<PostResponse> findAll() {
        return postRepository.findAll().stream().map(PostResponse::from).toList();
    }

    public PostResponse findById(Long id) {
        return PostResponse.from(findEntity(id));
    }

    @Transactional
    public PostResponse create(PostRequest request) {
        Post saved = postRepository.save(new Post(request.title(), request.content()));
        return PostResponse.from(saved);
    }

    @Transactional
    public PostResponse update(Long id, PostRequest request) {
        Post post = findEntity(id);
        post.update(request.title(), request.content());
        return PostResponse.from(post);
    }

    @Transactional
    public void delete(Long id) {
        postRepository.delete(findEntity(id));
    }

    private Post findEntity(Long id) {
        return postRepository.findById(id).orElseThrow(() -> new PostNotFoundException(id));
    }
}
