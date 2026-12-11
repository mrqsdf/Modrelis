package fr.mrqsdf.modrelisbackend.controller;

import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.info.ApiResponse;
import fr.mrqsdf.modrelisbackend.dto.info.Info;
import fr.mrqsdf.modrelisbackend.dto.page.CreatePageDTO;
import fr.mrqsdf.modrelisbackend.dto.page.MovePageDTO;
import fr.mrqsdf.modrelisbackend.dto.page.PageDTO;
import fr.mrqsdf.modrelisbackend.dto.page.UpdatePageDTO;
import fr.mrqsdf.modrelisbackend.service.PageService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/projects/{projectUuid}/pages")
public class PageController {
    private final PageService pages;

    public PageController(PageService pages) {
        this.pages = pages;
    }

    @GetMapping
    public List<PageDTO> list(@PathVariable UUID projectUuid) {
        return pages.list(projectUuid);
    }

    @GetMapping("/{pageUuid}")
    public PageDTO get(@PathVariable UUID projectUuid, @PathVariable UUID pageUuid) {
        return pages.getPage(projectUuid, pageUuid);
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PageDTO>> create(@PathVariable UUID projectUuid,
                                                        @Valid @RequestBody CreatePageDTO request) {
        var page = pages.create(projectUuid, request);
        return ResponseEntity.status(ApiInfo.PAGE_CREATED.httpStatus())
                .body(ApiResponse.of(ApiInfo.PAGE_CREATED, page));
    }

    @PutMapping("/{pageUuid}")
    public ApiResponse<PageDTO> update(@PathVariable UUID projectUuid, @PathVariable UUID pageUuid,
                                        @Valid @RequestBody UpdatePageDTO request) {
        return ApiResponse.of(ApiInfo.PAGE_UPDATED, pages.update(projectUuid, pageUuid, request));
    }

    @PatchMapping("/{pageUuid}/parent")
    public ApiResponse<PageDTO> move(@PathVariable UUID projectUuid, @PathVariable UUID pageUuid,
                                      @RequestBody MovePageDTO request) {
        return ApiResponse.of(ApiInfo.PAGE_MOVED, pages.move(projectUuid, pageUuid, request.parentUuid()));
    }

    @DeleteMapping("/{pageUuid}")
    public Info delete(@PathVariable UUID projectUuid, @PathVariable UUID pageUuid) {
        pages.delete(projectUuid, pageUuid);
        return ApiResponse.of(ApiInfo.PAGE_REMOVED);
    }
}
