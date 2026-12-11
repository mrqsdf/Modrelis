package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.page.CreatePageDTO;
import fr.mrqsdf.modrelisbackend.dto.page.PageDTO;
import fr.mrqsdf.modrelisbackend.dto.page.UpdatePageDTO;
import fr.mrqsdf.modrelisbackend.entity.Page;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.PageRepository;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
import fr.mrqsdf.modrelisbackend.storage.file.FileManager;
import fr.mrqsdf.modrelisbackend.storage.file.json.PageJson;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class PageService {
    private final PageRepository pages;
    private final ProjectRepository projects;
    private final FileManager files;
    private final ApplicationEventPublisher events;

    public PageService(PageRepository pages, ProjectRepository projects, FileManager files,
                       ApplicationEventPublisher events) {
        this.pages = pages;
        this.projects = projects;
        this.files = files;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<PageDTO> list(UUID projectUuid) {
        if (!projects.existsById(projectUuid)) throw new ApiException(ApiInfo.PROJECT_NOT_FOUND);
        return pages.findAllByProject_UuidOrderByTitleAscUuidAsc(projectUuid).stream()
                .map(this::load)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageDTO getPage(UUID projectUuid, UUID pageUuid) {
        return pages.findByUuidAndProject_Uuid(pageUuid, projectUuid).map(this::load)
                .orElseThrow(() -> new ApiException(ApiInfo.PAGE_NOT_FOUND));
    }

    @Transactional
    public PageDTO create(UUID projectUuid, CreatePageDTO request) {
        Project project = lockProject(projectUuid);
        var page = new Page(project, request.title().strip(), findParent(projectUuid, request.parentUuid()));
        page.setDescription(Objects.requireNonNullElse(request.description(), ""));
        page = pages.saveAndFlush(page);
        files.savePage(page, false);
        return toDTO(page);
    }

    @Transactional
    public PageDTO update(UUID projectUuid, UUID pageUuid, UpdatePageDTO request) {
        Page page = lockPage(projectUuid, pageUuid);
        PageDTO updated = updateContent(page, request.title().strip(),
                Objects.requireNonNullElse(request.description(), ""), false);
        events.publishEvent(new PageContentChanged(projectUuid, pageUuid, updated));
        return updated;
    }

    @Transactional
    public void autosave(UUID projectUuid, UUID pageUuid, String title, String description,
                         String previousTitle, String previousDescription) {
        Page page = lockPage(projectUuid, pageUuid);
        String currentText = readText(projectUuid, pageUuid);
        if ((title != null && !Objects.equals(page.getTitle(), previousTitle))
                || (description != null && !normalize(currentText).equals(previousDescription))) {
            throw new ApiException(ApiInfo.PAGE_CONTENT_CHANGED);
        }
        updateContent(page, title == null ? page.getTitle() : title,
                description == null ? currentText : description, true);
    }

    @Transactional
    public PageDTO move(UUID projectUuid, UUID pageUuid, UUID parentUuid) {
        // All hierarchy changes within a project take this lock before inspecting the ancestor chain.
        lockProject(projectUuid);
        Page page = lockPage(projectUuid, pageUuid);
        Page parent = findParent(projectUuid, parentUuid);
        var visited = new HashSet<UUID>();
        for (Page ancestor = parent; ancestor != null; ancestor = ancestor.getParent()) {
            if (pageUuid.equals(ancestor.getUuid()) || !visited.add(ancestor.getUuid())) {
                throw new ApiException(ApiInfo.PAGE_PARENT_CYCLE);
            }
        }
        if (Objects.equals(parentId(page), parentUuid)) return load(page);

        page.setParent(parent);
        page.setDescription(readText(projectUuid, pageUuid));
        page.updateTimer();
        pages.flush();
        files.savePage(page, false);
        return toDTO(page);
    }

    @Transactional
    public void delete(UUID projectUuid, UUID pageUuid) {
        lockProject(projectUuid);
        Page page = lockPage(projectUuid, pageUuid);
        if (pages.existsByParent_Uuid(pageUuid)) throw new ApiException(ApiInfo.PAGE_HAS_CHILDREN);
        pages.delete(page);
        pages.flush();
        files.deletePage(projectUuid, pageUuid);
        events.publishEvent(new PageContentChanged(projectUuid, pageUuid, null));
    }

    private PageDTO updateContent(Page page, String title, String text, boolean deferCommit) {
        page.setTitle(title);
        page.setDescription(text);
        page.updateTimer();
        pages.flush();
        files.savePage(page, deferCommit);
        return toDTO(page);
    }

    private Project lockProject(UUID uuid) {
        return projects.findForUpdateByUuid(uuid).orElseThrow(() -> new ApiException(ApiInfo.PROJECT_NOT_FOUND));
    }

    private Page lockPage(UUID projectUuid, UUID pageUuid) {
        return pages.findForUpdateByUuidAndProject_Uuid(pageUuid, projectUuid)
                .orElseThrow(() -> new ApiException(ApiInfo.PAGE_NOT_FOUND));
    }

    private Page findParent(UUID projectUuid, UUID parentUuid) {
        if (parentUuid == null) return null;
        return pages.findByUuidAndProject_Uuid(parentUuid, projectUuid)
                .orElseThrow(() -> new ApiException(ApiInfo.PAGE_PARENT_NOT_FOUND));
    }

    private PageDTO load(Page page) {
        page.setDescription(readText(page.getProject().getUuid(), page.getUuid()));
        return toDTO(page);
    }

    private String readText(UUID projectUuid, UUID pageUuid) {
        return files.loadPageJson(projectUuid, pageUuid).map(PageJson::description).orElse("");
    }

    private String normalize(String text) {
        return text.replace("\r\n", "\n").replace('\r', '\n');
    }

    private UUID parentId(Page page) {
        return page.getParent() == null ? null : page.getParent().getUuid();
    }

    private PageDTO toDTO(Page page) {
        return new PageDTO(page.getUuid(), page.getProject().getUuid(), parentId(page), page.getTitle(),
                page.getDescription(), page.getCreatedAt(), page.getUpdatedAt());
    }
}
