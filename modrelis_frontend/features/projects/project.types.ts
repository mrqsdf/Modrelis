export interface ProjectDto {
    name: string;
    uuid: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
    memberCount?: number;
}
