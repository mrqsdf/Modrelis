package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.page.PageDTO;

import java.util.UUID;

/** Sent after an HTTP update or deletion. A deleted page has no content. */
public record PageContentChanged(UUID projectUuid, UUID pageUuid, PageDTO page) {}
