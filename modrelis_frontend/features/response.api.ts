export interface ApiResponse<T> {
    code: string;
    description: string;
    data: T;
    timestamp: string;
}

export class ApiRequestError extends Error {
    constructor(
        public readonly status: number,
        public readonly response?: Partial<ApiResponse<unknown>>,
    ) {
        super(response?.description || `Requête impossible (${status})`);
        this.name = "ApiRequestError";
    }
}
