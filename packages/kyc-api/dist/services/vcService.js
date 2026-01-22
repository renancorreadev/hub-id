"use strict";
/**
 * Verifiable Credential Service
 *
 * Creates W3C compliant Verifiable Credentials and stores metadata on IPFS
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.vcService = void 0;
const web3_js_1 = require("@solana/web3.js");
const tweetnacl_1 = __importDefault(require("tweetnacl"));
const bs58_1 = __importDefault(require("bs58"));
const config_js_1 = require("../config.js");
const ipfsService_js_1 = require("./ipfsService.js");
const did_js_1 = require("../utils/did.js");
class VCService {
    /**
     * Create a complete Verifiable Credential package
     * - Creates holder and issuer DID Documents
     * - Creates the Verifiable Credential
     * - Signs the credential
     * - Uploads metadata to IPFS
     */
    async createVC(params) {
        try {
            const { holderWallet, credentialType, credentialPDA, sessionData, expiresAt, signature } = params;
            // Get issuer keypair
            const issuerKeypair = config_js_1.config.issuer.keypair;
            if (!issuerKeypair) {
                return { success: false, error: 'Issuer not configured' };
            }
            // Create DIDs
            const holderPubkey = new web3_js_1.PublicKey(holderWallet);
            const holderDid = (0, did_js_1.createDID)(holderPubkey);
            const issuerDid = (0, did_js_1.createDID)(issuerKeypair.publicKey);
            // Create DID Documents
            const holderDIDDocument = (0, did_js_1.createDIDDocument)(holderPubkey);
            const issuerDIDDocument = (0, did_js_1.createDIDDocument)(issuerKeypair.publicKey);
            // Create credential ID (using the on-chain PDA)
            const credentialId = `${issuerDid}:credential:${credentialPDA}`;
            // Create credential subject
            const credentialSubject = (0, did_js_1.createCredentialSubject)(credentialType, sessionData);
            // Create the Verifiable Credential
            const vc = (0, did_js_1.createVerifiableCredential)({
                credentialId,
                issuerDid,
                holderDid,
                credentialType,
                issuanceDate: new Date(),
                expirationDate: expiresAt,
                credentialSubject,
            });
            // Sign the credential
            const signedVC = await this.signCredential(vc, issuerKeypair);
            // Create full metadata
            const metadata = {
                '@context': [
                    'https://www.w3.org/2018/credentials/v1',
                    'https://credential-id.io/contexts/metadata/v1',
                ],
                verifiableCredential: signedVC,
                holderDIDDocument,
                issuerDIDDocument,
                onChainCredential: {
                    programId: config_js_1.config.program.credentialProgramId.toString(),
                    credentialPDA,
                    signature,
                },
                version: '1.0.0',
                createdAt: new Date().toISOString(),
            };
            // Upload to IPFS if configured
            let metadataUri;
            let ipfsHash;
            if (ipfsService_js_1.ipfsService.isConfigured()) {
                try {
                    const uploadResult = await ipfsService_js_1.ipfsService.uploadJson(metadata, `credential-${credentialPDA.slice(0, 8)}.json`);
                    metadataUri = uploadResult.ipfsUri;
                    ipfsHash = uploadResult.ipfsHash;
                }
                catch (ipfsError) {
                    console.warn('IPFS upload failed, continuing without metadata URI:', ipfsError.message);
                }
            }
            return {
                success: true,
                verifiableCredential: signedVC,
                didDocument: holderDIDDocument,
                metadataUri,
                ipfsHash,
            };
        }
        catch (error) {
            console.error('Create VC error:', error);
            return { success: false, error: error.message };
        }
    }
    /**
     * Sign a Verifiable Credential using Ed25519
     */
    async signCredential(vc, issuerKeypair) {
        // Create the message to sign (credential without proof)
        const message = JSON.stringify({
            '@context': vc['@context'],
            id: vc.id,
            type: vc.type,
            issuer: vc.issuer,
            issuanceDate: vc.issuanceDate,
            expirationDate: vc.expirationDate,
            credentialSubject: vc.credentialSubject,
        });
        // Sign using Ed25519
        const messageBytes = new TextEncoder().encode(message);
        const signatureBytes = tweetnacl_1.default.sign.detached(messageBytes, issuerKeypair.secretKey);
        const proofValue = bs58_1.default.encode(signatureBytes);
        // Create and attach proof
        const proof = (0, did_js_1.createCredentialProof)({
            verificationMethod: `${vc.issuer.id}#key-1`,
            proofValue,
            created: new Date(),
        });
        return {
            ...vc,
            proof,
        };
    }
    /**
     * Verify a Verifiable Credential signature
     */
    async verifyCredentialSignature(vc) {
        try {
            if (!vc.proof) {
                return { valid: false, error: 'No proof found in credential' };
            }
            // Extract issuer public key from DID
            const issuerDid = typeof vc.issuer === 'string' ? vc.issuer : vc.issuer.id;
            const issuerPubkey = this.extractPublicKeyFromDID(issuerDid);
            if (!issuerPubkey) {
                return { valid: false, error: 'Invalid issuer DID' };
            }
            // Recreate the message that was signed
            const message = JSON.stringify({
                '@context': vc['@context'],
                id: vc.id,
                type: vc.type,
                issuer: vc.issuer,
                issuanceDate: vc.issuanceDate,
                expirationDate: vc.expirationDate,
                credentialSubject: vc.credentialSubject,
            });
            const messageBytes = new TextEncoder().encode(message);
            const signatureBytes = bs58_1.default.decode(vc.proof.proofValue);
            const publicKeyBytes = new web3_js_1.PublicKey(issuerPubkey).toBytes();
            // Verify signature
            const isValid = tweetnacl_1.default.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
            return { valid: isValid };
        }
        catch (error) {
            return { valid: false, error: error.message };
        }
    }
    /**
     * Extract public key from a did:sol DID
     */
    extractPublicKeyFromDID(did) {
        const parts = did.split(':');
        if (parts.length === 3) {
            return parts[2]; // did:sol:publicKey
        }
        if (parts.length === 4) {
            return parts[3]; // did:sol:network:publicKey
        }
        return null;
    }
    /**
     * Fetch and verify a credential from IPFS
     */
    async fetchAndVerifyVC(metadataUri) {
        try {
            // Fetch from IPFS
            const metadata = await ipfsService_js_1.ipfsService.fetchMetadata(metadataUri);
            if (!metadata) {
                return { valid: false, error: 'Failed to fetch metadata from IPFS' };
            }
            // Verify the signature
            const verifyResult = await this.verifyCredentialSignature(metadata.verifiableCredential);
            if (!verifyResult.valid) {
                return { valid: false, error: verifyResult.error, metadata };
            }
            // Check expiration
            if (metadata.verifiableCredential.expirationDate) {
                const expirationDate = new Date(metadata.verifiableCredential.expirationDate);
                if (expirationDate < new Date()) {
                    return { valid: false, error: 'Credential has expired', metadata };
                }
            }
            return { valid: true, metadata };
        }
        catch (error) {
            return { valid: false, error: error.message };
        }
    }
    /**
     * Create a DID Document for a wallet
     */
    createDIDDocument(publicKey) {
        return (0, did_js_1.createDIDDocument)(publicKey);
    }
    /**
     * Create a DID for a wallet
     */
    createDID(publicKey) {
        return (0, did_js_1.createDID)(publicKey);
    }
}
exports.vcService = new VCService();
//# sourceMappingURL=vcService.js.map