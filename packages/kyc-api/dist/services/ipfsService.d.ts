/**
 * IPFS Service - Property Metadata and Image Storage
 *
 * Uses Pinata for IPFS pinning:
 * - Upload property images
 * - Create and pin metadata JSON
 * - Generate IPFS URIs for on-chain storage
 */
export interface PropertyMetadata {
    name: string;
    symbol: string;
    description: string;
    image: string;
    external_url?: string;
    attributes: PropertyAttribute[];
    properties: {
        files: PropertyFile[];
        category: string;
    };
}
export interface PropertyAttribute {
    trait_type: string;
    value: string | number;
    display_type?: string;
}
export interface PropertyFile {
    uri: string;
    type: string;
    cdn?: boolean;
}
export interface UploadResult {
    ipfsHash: string;
    ipfsUri: string;
    gatewayUrl: string;
    size?: number;
}
export interface PropertyMetadataInput {
    name: string;
    symbol: string;
    description: string;
    propertyType: string;
    location: string;
    propertyAddress: string;
    totalValueUsd: number;
    valuePerToken: number;
    annualYieldPercent: number;
    totalSupply: number;
    images: string[];
    documents?: string[];
    amenities?: string[];
    yearBuilt?: number;
    squareMeters?: number;
    bedrooms?: number;
    bathrooms?: number;
    parkingSpaces?: number;
}
declare class IpfsService {
    private baseUrl;
    /**
     * Check if Pinata is configured
     */
    isConfigured(): boolean;
    /**
     * Get authorization headers for Pinata API
     */
    private getHeaders;
    /**
     * Upload a file to IPFS via Pinata
     */
    uploadFile(fileBuffer: Buffer, fileName: string, mimeType: string): Promise<UploadResult>;
    /**
     * Upload JSON metadata to IPFS
     */
    uploadJson(data: object, name: string): Promise<UploadResult>;
    /**
     * Create and upload property metadata
     */
    createPropertyMetadata(input: PropertyMetadataInput): Promise<UploadResult>;
    /**
     * Get gateway URL for an IPFS URI
     */
    getGatewayUrl(ipfsUri: string): string;
    /**
     * Fetch metadata from IPFS
     */
    fetchMetadata(ipfsUri: string): Promise<PropertyMetadata | null>;
    /**
     * Unpin a file from Pinata
     */
    unpin(ipfsHash: string): Promise<boolean>;
    /**
     * List pinned files
     */
    listPins(filters?: {
        name?: string;
        status?: string;
    }): Promise<any[]>;
}
export declare const ipfsService: IpfsService;
export {};
//# sourceMappingURL=ipfsService.d.ts.map