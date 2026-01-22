/**
 * Credential Program - Devnet Integration Test
 *
 * Run with: npx ts-node tests/devnet_integration_test.ts
 */

import * as anchor from "@coral-xyz/anchor";
import { Connection, PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } from "@solana/web3.js";
import * as fs from "fs";
import * as path from "path";

// Configuration
const PROGRAM_ID = new PublicKey("FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt");
const RPC_URL = "https://api.devnet.solana.com";
const REPORT_PATH = path.join(__dirname, "../devnet_test_report.json");

// Load IDL
const IDL = require("../target/idl/credential_program.json");

interface TestResult {
  timestamp: string;
  network: string;
  programId: string;
  wallets: {
    admin: string;
    issuer: string;
    holder: string;
  };
  pdas: {
    network: string;
    issuer: string;
    credential: string;
  };
  tests: TestCase[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    duration: number;
  };
  recommendations: string[];
}

interface TestCase {
  name: string;
  description: string;
  status: "passed" | "failed" | "skipped";
  signature?: string;
  error?: string;
  duration: number;
  accountState?: any;
}

class DevnetIntegrationTest {
  private connection: Connection;
  private program: any;
  private provider: anchor.AnchorProvider;
  private admin: Keypair;
  private issuerAuthority: Keypair;
  private holder: Keypair;
  private networkPda: PublicKey;
  private issuerPda: PublicKey;
  private credentialPda: PublicKey;
  public results: TestResult;
  private startTime: number;

  constructor() {
    this.connection = new Connection(RPC_URL, "confirmed");
    this.startTime = Date.now();
    this.admin = Keypair.generate();
    this.issuerAuthority = Keypair.generate();
    this.holder = Keypair.generate();
    this.networkPda = PublicKey.default;
    this.issuerPda = PublicKey.default;
    this.credentialPda = PublicKey.default;

    this.results = {
      timestamp: new Date().toISOString(),
      network: "devnet",
      programId: PROGRAM_ID.toString(),
      wallets: { admin: "", issuer: "", holder: "" },
      pdas: { network: "", issuer: "", credential: "" },
      tests: [],
      summary: { total: 0, passed: 0, failed: 0, duration: 0 },
      recommendations: []
    };
  }

  async initialize(): Promise<void> {
    console.log("🚀 Initializing Devnet Integration Test\n");
    console.log("═".repeat(60));

    // Load admin keypair from Solana config
    const keypairPath = process.env.HOME + "/.config/solana/id.json";
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, "utf-8"));
    this.admin = Keypair.fromSecretKey(Uint8Array.from(keypairData));

    // Generate test keypairs
    this.issuerAuthority = Keypair.generate();
    this.holder = Keypair.generate();

    // Setup provider
    const wallet = new anchor.Wallet(this.admin);
    this.provider = new anchor.AnchorProvider(this.connection, wallet, {
      commitment: "confirmed",
      preflightCommitment: "confirmed"
    });
    anchor.setProvider(this.provider);

    // Initialize program
    this.program = new anchor.Program(IDL, this.provider);

    // Derive PDAs
    [this.networkPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("credential_network")],
      PROGRAM_ID
    );

    [this.issuerPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("issuer"), this.issuerAuthority.publicKey.toBuffer()],
      PROGRAM_ID
    );

    [this.credentialPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("credential"), this.holder.publicKey.toBuffer()],
      PROGRAM_ID
    );

    // Store in results
    this.results.wallets = {
      admin: this.admin.publicKey.toString(),
      issuer: this.issuerAuthority.publicKey.toString(),
      holder: this.holder.publicKey.toString()
    };

    this.results.pdas = {
      network: this.networkPda.toString(),
      issuer: this.issuerPda.toString(),
      credential: this.credentialPda.toString()
    };

    console.log("📋 Configuration:");
    console.log(`   Program ID: ${PROGRAM_ID.toString()}`);
    console.log(`   Admin: ${this.admin.publicKey.toString()}`);
    console.log(`   Issuer Authority: ${this.issuerAuthority.publicKey.toString()}`);
    console.log(`   Holder: ${this.holder.publicKey.toString()}`);
    console.log(`   Network PDA: ${this.networkPda.toString()}`);
    console.log(`   Issuer PDA: ${this.issuerPda.toString()}`);
    console.log(`   Credential PDA: ${this.credentialPda.toString()}`);
    console.log("═".repeat(60) + "\n");
  }

  private async runTest(
    name: string,
    description: string,
    testFn: () => Promise<{ signature?: string; accountState?: any }>
  ): Promise<void> {
    const testStart = Date.now();
    const testCase: TestCase = {
      name,
      description,
      status: "passed",
      duration: 0
    };

    console.log(`\n📌 ${name}`);
    console.log(`   ${description}`);

    try {
      const result = await testFn();
      testCase.signature = result.signature;
      testCase.accountState = result.accountState;
      testCase.status = "passed";
      console.log(`   ✅ PASSED`);
      if (result.signature) {
        console.log(`   📝 Signature: ${result.signature}`);
        console.log(`   🔗 Explorer: https://explorer.solana.com/tx/${result.signature}?cluster=devnet`);
      }
      this.results.summary.passed++;
    } catch (error: any) {
      testCase.status = "failed";
      testCase.error = error.message || error.toString();
      console.log(`   ❌ FAILED: ${testCase.error}`);
      this.results.summary.failed++;
    }

    testCase.duration = Date.now() - testStart;
    this.results.tests.push(testCase);
    this.results.summary.total++;
  }

  async fundTestAccounts(): Promise<void> {
    console.log("💰 Funding test accounts...");

    const adminBalance = await this.connection.getBalance(this.admin.publicKey);
    console.log(`   Admin balance: ${adminBalance / LAMPORTS_PER_SOL} SOL`);

    // Transfer SOL from admin to issuer authority (more reliable than airdrop)
    try {
      const transferTx = new anchor.web3.Transaction().add(
        anchor.web3.SystemProgram.transfer({
          fromPubkey: this.admin.publicKey,
          toPubkey: this.issuerAuthority.publicKey,
          lamports: 0.1 * LAMPORTS_PER_SOL,
        })
      );
      const sig1 = await this.provider.sendAndConfirm(transferTx);
      console.log(`   Funded issuer: 0.1 SOL (from admin)`);
    } catch (e: any) {
      console.log(`   ⚠️  Transfer to issuer failed: ${e.message}`);
    }

    // Transfer SOL from admin to holder
    try {
      const transferTx2 = new anchor.web3.Transaction().add(
        anchor.web3.SystemProgram.transfer({
          fromPubkey: this.admin.publicKey,
          toPubkey: this.holder.publicKey,
          lamports: 0.01 * LAMPORTS_PER_SOL,
        })
      );
      const sig2 = await this.provider.sendAndConfirm(transferTx2);
      console.log(`   Funded holder: 0.01 SOL (from admin)`);
    } catch (e: any) {
      console.log(`   ⚠️  Transfer to holder failed: ${e.message}`);
    }

    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  async checkExistingState(): Promise<boolean> {
    console.log("\n🔍 Checking existing state on devnet...");

    try {
      const networkAccount = await (this.program.account as any).credentialNetwork.fetch(this.networkPda);
      console.log(`   ✅ Network already initialized`);
      console.log(`   Network name: ${networkAccount.name}`);
      console.log(`   Total issuers: ${networkAccount.totalIssuers.toString()}`);
      console.log(`   Total credentials: ${networkAccount.totalCredentialsIssued.toString()}`);
      return true;
    } catch (e) {
      console.log(`   ℹ️  Network not initialized yet`);
      return false;
    }
  }

  async runAllTests(): Promise<void> {
    await this.fundTestAccounts();

    const networkExists = await this.checkExistingState();

    // Test 1: Initialize Network (skip if already exists)
    if (!networkExists) {
      await this.runTest(
        "1. Initialize Network",
        "Create the credential network configuration",
        async () => {
          const networkName = "Hub Credential Network - Devnet";
          const credentialFeeLamports = new anchor.BN(10000);

          const tx = await this.program.methods
            .initializeNetwork(networkName, credentialFeeLamports)
            .accounts({
              admin: this.admin.publicKey,
              network: this.networkPda,
              systemProgram: SystemProgram.programId,
            })
            .rpc();

          const networkAccount = await (this.program.account as any).credentialNetwork.fetch(this.networkPda);

          return {
            signature: tx,
            accountState: {
              name: networkAccount.name,
              admin: networkAccount.admin.toString(),
              isActive: networkAccount.isActive,
              totalIssuers: networkAccount.totalIssuers.toString(),
              credentialFeeLamports: networkAccount.credentialFeeLamports.toString()
            }
          };
        }
      );
    } else {
      this.results.tests.push({
        name: "1. Initialize Network",
        description: "Network already exists - skipped",
        status: "skipped",
        duration: 0
      });
      this.results.summary.total++;
    }

    // Test 2: Register Issuer
    await this.runTest(
      "2. Register Issuer",
      "Register a new credential issuer authority",
      async () => {
        const issuerName = `Test Issuer ${Date.now()}`;
        const issuerUri = "https://kyc.hubtoken.io/issuer/test";

        const tx = await this.program.methods
          .registerIssuer(issuerName, issuerUri)
          .accounts({
            admin: this.admin.publicKey,
            network: this.networkPda,
            issuerAuthority: this.issuerAuthority.publicKey,
            issuer: this.issuerPda,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        const issuerAccount = await (this.program.account as any).credentialIssuer.fetch(this.issuerPda);

        return {
          signature: tx,
          accountState: {
            authority: issuerAccount.authority.toString(),
            name: issuerAccount.name,
            uri: issuerAccount.uri,
            isActive: issuerAccount.isActive,
            canIssueKyc: issuerAccount.canIssueKyc,
            canIssueAccredited: issuerAccount.canIssueAccredited,
            credentialsIssued: issuerAccount.credentialsIssued.toString()
          }
        };
      }
    );

    // Test 3: Issue Credential
    await this.runTest(
      "3. Issue Credential",
      "Issue a KYC credential to the holder wallet",
      async () => {
        const credentialType = 0; // KycBasic
        const expiryTimestamp = new anchor.BN(Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60);
        const metadataUri = `https://kyc.hubtoken.io/credentials/${Date.now()}`;

        const tx = await this.program.methods
          .issueCredential(credentialType, expiryTimestamp, metadataUri)
          .accounts({
            issuerAuthority: this.issuerAuthority.publicKey,
            network: this.networkPda,
            issuer: this.issuerPda,
            holder: this.holder.publicKey,
            credential: this.credentialPda,
            systemProgram: SystemProgram.programId,
          })
          .signers([this.issuerAuthority])
          .rpc();

        const credentialAccount = await (this.program.account as any).userCredential.fetch(this.credentialPda);

        return {
          signature: tx,
          accountState: {
            holder: credentialAccount.holder.toString(),
            issuer: credentialAccount.issuer.toString(),
            credentialType: Object.keys(credentialAccount.credentialType)[0],
            status: Object.keys(credentialAccount.status)[0],
            issuedAt: new Date(credentialAccount.issuedAt.toNumber() * 1000).toISOString(),
            expiresAt: new Date(credentialAccount.expiresAt.toNumber() * 1000).toISOString(),
            metadataUri: credentialAccount.metadataUri
          }
        };
      }
    );

    // Test 4: Verify Credential
    await this.runTest(
      "4. Verify Credential",
      "Verify the active credential (simulates Transfer Hook check)",
      async () => {
        const tx = await this.program.methods
          .verifyCredential()
          .accounts({
            holder: this.holder.publicKey,
            credential: this.credentialPda,
          })
          .rpc();

        const credentialAccount = await (this.program.account as any).userCredential.fetch(this.credentialPda);

        return {
          signature: tx,
          accountState: {
            status: Object.keys(credentialAccount.status)[0],
            lastVerifiedAt: new Date(credentialAccount.lastVerifiedAt.toNumber() * 1000).toISOString()
          }
        };
      }
    );

    // Test 5: Refresh Credential
    await this.runTest(
      "5. Refresh Credential",
      "Extend the credential expiration date",
      async () => {
        const newExpiryTimestamp = new anchor.BN(Math.floor(Date.now() / 1000) + 2 * 365 * 24 * 60 * 60);

        const tx = await this.program.methods
          .refreshCredential(newExpiryTimestamp)
          .accounts({
            issuerAuthority: this.issuerAuthority.publicKey,
            issuer: this.issuerPda,
            holder: this.holder.publicKey,
            credential: this.credentialPda,
          })
          .signers([this.issuerAuthority])
          .rpc();

        const credentialAccount = await (this.program.account as any).userCredential.fetch(this.credentialPda);

        return {
          signature: tx,
          accountState: {
            newExpiresAt: new Date(credentialAccount.expiresAt.toNumber() * 1000).toISOString(),
            lastVerifiedAt: new Date(credentialAccount.lastVerifiedAt.toNumber() * 1000).toISOString()
          }
        };
      }
    );

    // Test 6: Revoke Credential
    await this.runTest(
      "6. Revoke Credential",
      "Revoke the credential (issuer authority)",
      async () => {
        const reason = "Test revocation - compliance check";

        const tx = await this.program.methods
          .revokeCredential(reason)
          .accounts({
            authority: this.issuerAuthority.publicKey,
            network: this.networkPda,
            issuer: this.issuerPda,
            holder: this.holder.publicKey,
            credential: this.credentialPda,
          })
          .signers([this.issuerAuthority])
          .rpc();

        const credentialAccount = await (this.program.account as any).userCredential.fetch(this.credentialPda);

        return {
          signature: tx,
          accountState: {
            status: Object.keys(credentialAccount.status)[0],
            revocationReason: credentialAccount.revocationReason
          }
        };
      }
    );

    // Test 7: Verify Revoked Credential (should fail)
    await this.runTest(
      "7. Verify Revoked Credential (Expected Failure)",
      "Attempt to verify a revoked credential - should return error",
      async () => {
        try {
          await this.program.methods
            .verifyCredential()
            .accounts({
              holder: this.holder.publicKey,
              credential: this.credentialPda,
            })
            .rpc();

          throw new Error("Should have failed but succeeded");
        } catch (error: any) {
          if (error.message === "Should have failed but succeeded") {
            throw error;
          }
          return {
            accountState: {
              errorReceived: true,
              errorMessage: "Credential verification correctly rejected"
            }
          };
        }
      }
    );

    // Test 8: Close Credential (reclaim rent)
    await this.runTest(
      "8. Close Credential",
      "Close the revoked credential and reclaim rent",
      async () => {
        const tx = await this.program.methods
          .closeCredential()
          .accounts({
            authority: this.admin.publicKey,
            network: this.networkPda,
            holder: this.holder.publicKey,
            credential: this.credentialPda,
          })
          .rpc();

        return {
          signature: tx,
          accountState: {
            closed: true,
            rentReclaimed: true
          }
        };
      }
    );

    // Test 9: Set Network Active (pause)
    await this.runTest(
      "9. Pause Network",
      "Pause the network (set is_active = false)",
      async () => {
        const tx = await this.program.methods
          .setNetworkActive(false)
          .accounts({
            admin: this.admin.publicKey,
            network: this.networkPda,
          })
          .rpc();

        const networkAccount = await (this.program.account as any).credentialNetwork.fetch(this.networkPda);

        return {
          signature: tx,
          accountState: {
            isActive: networkAccount.isActive
          }
        };
      }
    );

    // Test 10: Set Network Active (unpause)
    await this.runTest(
      "10. Unpause Network",
      "Unpause the network (set is_active = true)",
      async () => {
        const tx = await this.program.methods
          .setNetworkActive(true)
          .accounts({
            admin: this.admin.publicKey,
            network: this.networkPda,
          })
          .rpc();

        const networkAccount = await (this.program.account as any).credentialNetwork.fetch(this.networkPda);

        return {
          signature: tx,
          accountState: {
            isActive: networkAccount.isActive
          }
        };
      }
    );

    // Test 11: Set Issuer Active (deactivate)
    await this.runTest(
      "11. Deactivate Issuer",
      "Deactivate the issuer",
      async () => {
        const tx = await this.program.methods
          .setIssuerActive(this.issuerAuthority.publicKey, false)
          .accounts({
            admin: this.admin.publicKey,
            network: this.networkPda,
            issuer: this.issuerPda,
          })
          .rpc();

        const issuerAccount = await (this.program.account as any).credentialIssuer.fetch(this.issuerPda);

        return {
          signature: tx,
          accountState: {
            isActive: issuerAccount.isActive
          }
        };
      }
    );

    // Test 12: Set Issuer Active (reactivate)
    await this.runTest(
      "12. Reactivate Issuer",
      "Reactivate the issuer",
      async () => {
        const tx = await this.program.methods
          .setIssuerActive(this.issuerAuthority.publicKey, true)
          .accounts({
            admin: this.admin.publicKey,
            network: this.networkPda,
            issuer: this.issuerPda,
          })
          .rpc();

        const issuerAccount = await (this.program.account as any).credentialIssuer.fetch(this.issuerPda);

        return {
          signature: tx,
          accountState: {
            isActive: issuerAccount.isActive
          }
        };
      }
    );

    await this.collectFinalState();
  }

  async collectFinalState(): Promise<void> {
    console.log("\n" + "═".repeat(60));
    console.log("📊 FINAL STATE");
    console.log("═".repeat(60));

    try {
      const networkAccount = await (this.program.account as any).credentialNetwork.fetch(this.networkPda);
      console.log("\n🌐 Network State:");
      console.log(`   Name: ${networkAccount.name}`);
      console.log(`   Total Issuers: ${networkAccount.totalIssuers.toString()}`);
      console.log(`   Total Credentials Issued: ${networkAccount.totalCredentialsIssued.toString()}`);
      console.log(`   Active Credentials: ${networkAccount.activeCredentials.toString()}`);
      console.log(`   Is Active: ${networkAccount.isActive}`);
    } catch (e) {
      console.log("\n⚠️  Could not fetch network state");
    }

    try {
      const issuerAccount = await (this.program.account as any).credentialIssuer.fetch(this.issuerPda);
      console.log("\n👤 Issuer State:");
      console.log(`   Name: ${issuerAccount.name}`);
      console.log(`   Credentials Issued: ${issuerAccount.credentialsIssued.toString()}`);
      console.log(`   Active Credentials: ${issuerAccount.activeCredentials.toString()}`);
      console.log(`   Revoked Credentials: ${issuerAccount.revokedCredentials.toString()}`);
    } catch (e) {
      console.log("\n⚠️  Could not fetch issuer state");
    }

    try {
      const credentialAccount = await (this.program.account as any).userCredential.fetch(this.credentialPda);
      console.log("\n📜 Credential State:");
      console.log(`   Holder: ${credentialAccount.holder.toString()}`);
      console.log(`   Status: ${Object.keys(credentialAccount.status)[0]}`);
      console.log(`   Type: ${Object.keys(credentialAccount.credentialType)[0]}`);
      console.log(`   Revocation Reason: ${credentialAccount.revocationReason || "N/A"}`);
    } catch (e) {
      console.log("\n⚠️  Could not fetch credential state");
    }
  }

  generateRecommendations(): void {
    const recommendations: string[] = [];

    const failedTests = this.results.tests.filter(t => t.status === "failed");

    if (failedTests.length > 0) {
      recommendations.push("🔴 CRITICAL: Fix failing tests before production deployment");
      failedTests.forEach(t => {
        recommendations.push(`   - ${t.name}: ${t.error}`);
      });
    }

    recommendations.push("");
    recommendations.push("🔒 SECURITY RECOMMENDATIONS:");
    recommendations.push("   1. Implement admin key rotation mechanism");
    recommendations.push("   2. Add network pause/unpause functionality");
    recommendations.push("   3. Validate issuer capability flags (can_issue_kyc, can_issue_accredited)");
    recommendations.push("   4. Fix admin revocation PDA derivation bug");
    recommendations.push("   5. Add credential close instruction for rent reclamation");

    recommendations.push("");
    recommendations.push("⚙️ OPERATIONAL RECOMMENDATIONS:");
    recommendations.push("   1. Set up monitoring for CredentialIssued and CredentialRevoked events");
    recommendations.push("   2. Implement off-chain indexer for credential status queries");
    recommendations.push("   3. Add rate limiting for credential issuance");
    recommendations.push("   4. Create admin dashboard for network management");

    recommendations.push("");
    recommendations.push("🚀 FEATURE RECOMMENDATIONS:");
    recommendations.push("   1. Support multiple credentials per holder (modify PDA seeds)");
    recommendations.push("   2. Add credential suspension/unsuspension");
    recommendations.push("   3. Implement credential transfer between wallets");
    recommendations.push("   4. Add batch credential operations");
    recommendations.push("   5. Integrate with W3C Verifiable Credentials standard");

    this.results.recommendations = recommendations;
  }

  async saveReport(): Promise<void> {
    this.results.summary.duration = Date.now() - this.startTime;
    this.generateRecommendations();

    fs.writeFileSync(REPORT_PATH, JSON.stringify(this.results, null, 2));
    console.log(`\n📄 Report saved to: ${REPORT_PATH}`);
  }

  printSummary(): void {
    console.log("\n" + "═".repeat(60));
    console.log("📈 TEST SUMMARY");
    console.log("═".repeat(60));
    console.log(`   Total Tests: ${this.results.summary.total}`);
    console.log(`   ✅ Passed: ${this.results.summary.passed}`);
    console.log(`   ❌ Failed: ${this.results.summary.failed}`);
    console.log(`   ⏱️  Duration: ${(this.results.summary.duration / 1000).toFixed(2)}s`);

    console.log("\n📋 RECOMMENDATIONS:");
    this.results.recommendations.forEach(r => console.log(`   ${r}`));

    console.log("\n" + "═".repeat(60));
  }
}

// Main execution
async function main() {
  const test = new DevnetIntegrationTest();

  try {
    await test.initialize();
    await test.runAllTests();
    await test.saveReport();
    test.printSummary();

    process.exit(test.results.summary.failed > 0 ? 1 : 0);
  } catch (error) {
    console.error("\n❌ Test execution failed:", error);
    process.exit(1);
  }
}

main();
