package fr.mrqsdf.modrelisbackend.dto.info;

import org.springframework.http.HttpStatus;

public enum ApiInfo {

    PAGE_CREATED("PAGE_CREATED", "La page a bien été créée", HttpStatus.CREATED),
    PAGE_UPDATED("PAGE_UPDATED", "La page a bien été mise à jour", HttpStatus.OK),
    PAGE_MOVED("PAGE_MOVED", "La page a bien été déplacée", HttpStatus.OK),
    PAGE_REMOVED("PAGE_REMOVED", "La page a bien été supprimée", HttpStatus.OK),
    PAGE_NOT_FOUND("PAGE_NOT_FOUND", "La page demandée n'existe pas dans ce projet", HttpStatus.NOT_FOUND),
    PAGE_PARENT_NOT_FOUND("PAGE_PARENT_NOT_FOUND", "La page parente n'existe pas dans ce projet", HttpStatus.NOT_FOUND),
    PAGE_PARENT_CYCLE("PAGE_PARENT_CYCLE", "Une page ne peut pas être déplacée sous elle-même ou sous un descendant", HttpStatus.CONFLICT),
    PAGE_CONTENT_CHANGED("PAGE_CONTENT_CHANGED", "La page a été modifiée depuis son ouverture", HttpStatus.CONFLICT),
    PAGE_HAS_CHILDREN("PAGE_HAS_CHILDREN", "Déplace les sous-pages avant de supprimer cette page", HttpStatus.CONFLICT),
    PAGE_SAVE_ERROR("PAGE_SAVE_ERROR", "Impossible de sauvegarder la page", HttpStatus.INTERNAL_SERVER_ERROR),
    PAGE_LOAD_ERROR("PAGE_LOAD_ERROR", "Impossible de charger la page", HttpStatus.INTERNAL_SERVER_ERROR),
    PAGE_DELETE_ERROR("PAGE_DELETE_ERROR", "Impossible de supprimer le fichier de la page", HttpStatus.INTERNAL_SERVER_ERROR),

    CARD_CREATED("CARD_CREATED", "La carte a bien été créée", HttpStatus.CREATED),

    CARD_REMOVED("CARD_REMOVED", "La carte a bien été supprimée", HttpStatus.OK),

    CARD_NOT_FOUND("CARD_NOT_FOUND", "La carte demandée n'existe pas", HttpStatus.NOT_FOUND),

    CARD_TYPE_CREATED("CARD_TYPE_CREATED", "La card type a bien été créée", HttpStatus.CREATED),

    CARD_TYPE_REMOVED("CARD_TYPE_REMOVED", "La carte type a bien été supprimée", HttpStatus.OK),

    CARD_TYPE_NOT_FOUND("CARD_TYPE_NOT_FOUND", "Le type de carte demandé n'existe pas", HttpStatus.NOT_FOUND),

    CARD_TYPE_WRONG_PROJECT("CARD_TYPE_WRONG_PROJECT", "Le type de carte n'appartient pas au projet", HttpStatus.BAD_REQUEST),

    CARD_FIELD_CREATED("CARD_FIELD_CREATED", "La card field a bien été créée", HttpStatus.CREATED),

    CARD_FIELD_REMOVED("CARD_FIELD_REMOVED", "La card field a bien été supprimée", HttpStatus.OK),

    CARD_FIELD_NOT_FOUND("CARD_FIELD_NOT_FOUND", "Le card field demandé n'existe pas", HttpStatus.NOT_FOUND),

    PROJECT_CREATED("PROJECT_CREATED", "Le projet a bien été créée", HttpStatus.CREATED),

    PROJECT_REMOVED("PROJECT_REMOVED", "Le projet a bien été supprimée", HttpStatus.OK),

    PROJECT_NOT_FOUND("PROJECT_NOT_FOUND", "Le projet demandé n'existe pas", HttpStatus.NOT_FOUND),

    DATA_CONFLICT("DATA_CONFLICT", "Ces données existent déjà", HttpStatus.CONFLICT),

    INVALID_REQUEST("INVALID_REQUEST", "La requête envoyée est invalide", HttpStatus.BAD_REQUEST),

    INVALID_REQUEST_DATA("INVALID_REQUEST_DATA", "Certaines données envoyées sont invalides", HttpStatus.BAD_REQUEST),

    INTERNAL_ERROR("INTERNAL_ERROR", "Une erreur interne est survenue", HttpStatus.INTERNAL_SERVER_ERROR),

    CARD_MOVED("CARD_MOVED", "La carte a bien été déplacée", HttpStatus.OK),

    CARD_UPDATED("CARD_UPDATED", "La carte a bien été mise à jour", HttpStatus.OK),

    CARD_FIELD_UPDATED("CARD_FIELD_UPDATED", "Le card field a bien été mis à jour", HttpStatus.OK),

    CARD_SAVE_ERROR("CARD_SAVE_ERROR", "Une erreur est survenue lors de la sauvegarde de la carte", HttpStatus.INTERNAL_SERVER_ERROR),

    PROJECT_SAVE_ERROR("PROJECT_SAVE_ERROR", "Une erreur est survenue lors de la sauvegarde du projet", HttpStatus.INTERNAL_SERVER_ERROR), CARD_TYPE_SAVE_ERROR("CARD_TYPE_SAVE_ERROR", "Une erreur est survenue lors de la sauvegarde du type de carte", HttpStatus.INTERNAL_SERVER_ERROR),

    CARD_LOAD_ERROR("CARD_LOAD_ERROR", "Une erreur est survenue lors du chargement de la carte", HttpStatus.INTERNAL_SERVER_ERROR),

    CARD_TYPE_LOAD_ERROR("CARD_TYPE_LOAD_ERROR", "Une erreur est survenue lors du chargement du type de carte", HttpStatus.INTERNAL_SERVER_ERROR),

    PROJECT_LOAD_ERROR("PROJECT_LOAD_ERROR", "Une erreur est survenue lors du chargement du projet", HttpStatus.INTERNAL_SERVER_ERROR),

    FILE_NOT_FOUND("FILE_NOT_FOUND", "Le fichier demandé n'existe pas", HttpStatus.NOT_FOUND),

    CARD_TYPE_UPDATED("CARD_TYPE_UPDATED", "Le type de carte a bien été mis à jour", HttpStatus.OK),

    USER_CREATED("USER_CREATED", "L'utilisateur a bien été créé", HttpStatus.CREATED),

    USER_DELETED("USER_DELETED", "L'utilisateur a bien été supprimé", HttpStatus.OK),

    USER_UPDATED("USER_UPDATED", "L'utilisateur a bien été mis à jour", HttpStatus.OK),

    USER_PASSWORD_RESET("USER_PASSWORD_RESET", "Le mot de passe de l'utilisateur a bien été réinitialisé", HttpStatus.OK),

    USER_NOT_FOUND("USER_NOT_FOUND", "L'utilisateur demandé n'existe pas", HttpStatus.NOT_FOUND),

    USER_ALREADY_EXISTS("USER_ALREADY_EXISTS", "Un utilisateur avec cet email ou ce nom d'utilisateur existe déjà", HttpStatus.CONFLICT),

    USER_UPDATE_ERROR("USER_UPDATE_ERROR", "Une erreur est survenue lors de la mise à jour de l'utilisateur", HttpStatus.INTERNAL_SERVER_ERROR),

    USER_RESET_PASSWORD_ERROR("USER_RESET_PASSWORD_ERROR", "Une erreur est survenue lors de la réinitialisation du mot de passe", HttpStatus.INTERNAL_SERVER_ERROR),

    LOGGED("LOGGED", "L'utilisateur est connecté", HttpStatus.OK),

    LOGGED_OUT("LOGGED_OUT", "L'utilisateur est déconnecté", HttpStatus.OK),

    BAD_CREDENTIALS("BAD_CREDENTIALS", "Identifiants invalides", HttpStatus.UNAUTHORIZED),

    ROLE_NOT_FOUND("ROLE_NOT_FOUND", "Le rôle demandé n'existe pas", HttpStatus.NOT_FOUND);


    private final String code;
    private final String description;
    private final HttpStatus httpStatus;

    ApiInfo(String code, String description, HttpStatus httpStatus) {
        this.code = code;
        this.description = description;
        this.httpStatus = httpStatus;
    }

    public String code() {
        return code;
    }

    public String description() {
        return description;
    }

    public HttpStatus httpStatus() {
        return httpStatus;
    }
}
