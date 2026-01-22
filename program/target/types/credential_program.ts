/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/credential_program.json`.
 */
export type CredentialProgram = {
  "address": "FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt",
  "metadata": {
    "name": "credentialProgram",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Hub Credential Protocol - On-chain KYC/Verifiable Credentials for Real Estate Tokenization"
  },
  "docs": [
    "Hub Credential Protocol",
    "",
    "A decentralized KYC/Verifiable Credentials system for Real Estate Tokenization.",
    "Implements W3C DID and Verifiable Credentials standards on Solana.",
    "",
    "## Features",
    "- On-chain credential storage with W3C VC compatibility",
    "- DID:sol method support (did:sol:network:pubkey)",
    "- Multiple credential types (KYC, Accredited Investor, etc.)",
    "- Issuer authorization system",
    "- Credential revocation and refresh",
    "- Integration with Token-2022 Transfer Hooks",
    "- Full event emission for indexing",
    "",
    "## DID Format",
    "This program uses the `did:sol` method:",
    "- `did:sol:devnet:<pubkey>` for devnet",
    "- `did:sol:mainnet-beta:<pubkey>` for mainnet",
    "",
    "## Verifiable Credential Metadata",
    "The `metadata_uri` field should point to a W3C VC JSON-LD document:",
    "```json",
    "{",
    "\"@context\": [\"https://www.w3.org/2018/credentials/v1\"],",
    "\"type\": [\"VerifiableCredential\", \"KYCCredential\"],",
    "\"issuer\": \"did:sol:devnet:<issuer_pubkey>\",",
    "\"credentialSubject\": {",
    "\"id\": \"did:sol:devnet:<holder_pubkey>\",",
    "\"kycLevel\": \"basic\"",
    "}",
    "}",
    "```"
  ],
  "instructions": [
    {
      "name": "closeCredential",
      "docs": [
        "Close a revoked or expired credential account",
        "Reclaims rent to the authority (holder or admin)",
        "",
        "# Events",
        "Emits `CredentialClosed` event"
      ],
      "discriminator": [
        213,
        210,
        242,
        210,
        169,
        79,
        220,
        112
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true
        },
        {
          "name": "network",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108,
                  95,
                  110,
                  101,
                  116,
                  119,
                  111,
                  114,
                  107
                ]
              }
            ]
          }
        },
        {
          "name": "holder"
        },
        {
          "name": "credential",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "holder"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "initializeNetwork",
      "docs": [
        "Initialize the credential network configuration",
        "Only called once by the protocol admin",
        "",
        "# Arguments",
        "* `network_name` - Human readable network name (max 64 chars)",
        "* `credential_fee_lamports` - Fee charged for credential operations",
        "",
        "# Events",
        "Emits `NetworkInitialized` event"
      ],
      "discriminator": [
        75,
        50,
        251,
        50,
        0,
        159,
        20,
        5
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "network",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108,
                  95,
                  110,
                  101,
                  116,
                  119,
                  111,
                  114,
                  107
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "networkName",
          "type": "string"
        },
        {
          "name": "credentialFeeLamports",
          "type": "u64"
        }
      ]
    },
    {
      "name": "issueCredential",
      "docs": [
        "Issue a W3C Verifiable Credential to a wallet",
        "Called by authorized issuers after off-chain KYC verification",
        "",
        "# Arguments",
        "* `credential_type` - Type of credential (0-5, see CredentialType enum)",
        "* `expiry_timestamp` - Unix timestamp when credential expires (0 = never)",
        "* `metadata_uri` - URI to W3C VC JSON-LD document (IPFS/Arweave)",
        "",
        "# Events",
        "Emits `CredentialIssued` event",
        "",
        "# DID Integration",
        "The holder's DID is automatically derived as:",
        "`did:sol:<network>:<holder_pubkey>`"
      ],
      "discriminator": [
        255,
        193,
        171,
        224,
        68,
        171,
        194,
        87
      ],
      "accounts": [
        {
          "name": "issuerAuthority",
          "writable": true,
          "signer": true
        },
        {
          "name": "network",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108,
                  95,
                  110,
                  101,
                  116,
                  119,
                  111,
                  114,
                  107
                ]
              }
            ]
          }
        },
        {
          "name": "issuer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  115,
                  115,
                  117,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "issuerAuthority"
              }
            ]
          }
        },
        {
          "name": "holder",
          "docs": [
            "The wallet receiving the credential"
          ]
        },
        {
          "name": "credential",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "holder"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "credentialType",
          "type": "u8"
        },
        {
          "name": "expiryTimestamp",
          "type": "i64"
        },
        {
          "name": "metadataUri",
          "type": "string"
        }
      ]
    },
    {
      "name": "refreshCredential",
      "docs": [
        "Refresh/renew a credential",
        "Extends expiry without requiring full re-verification",
        "",
        "# Arguments",
        "* `new_expiry_timestamp` - New expiration timestamp",
        "",
        "# Events",
        "Emits `CredentialRefreshed` event"
      ],
      "discriminator": [
        178,
        92,
        41,
        191,
        135,
        68,
        149,
        9
      ],
      "accounts": [
        {
          "name": "issuerAuthority",
          "writable": true,
          "signer": true
        },
        {
          "name": "issuer",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  115,
                  115,
                  117,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "issuerAuthority"
              }
            ]
          }
        },
        {
          "name": "holder",
          "docs": [
            "The wallet whose credential is being refreshed"
          ]
        },
        {
          "name": "credential",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "holder"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "newExpiryTimestamp",
          "type": "i64"
        }
      ]
    },
    {
      "name": "registerIssuer",
      "docs": [
        "Register a new credential issuer",
        "Issuers can issue credentials to users after off-chain KYC verification",
        "",
        "# Arguments",
        "* `issuer_name` - Organization name (max 64 chars)",
        "* `issuer_uri` - URI to issuer metadata/DID document (max 200 chars)",
        "",
        "# Events",
        "Emits `IssuerRegistered` event"
      ],
      "discriminator": [
        145,
        117,
        52,
        59,
        189,
        27,
        127,
        18
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "network",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108,
                  95,
                  110,
                  101,
                  116,
                  119,
                  111,
                  114,
                  107
                ]
              }
            ]
          }
        },
        {
          "name": "issuerAuthority",
          "docs": [
            "The authority that will control the issuer"
          ]
        },
        {
          "name": "issuer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  115,
                  115,
                  117,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "issuerAuthority"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "issuerName",
          "type": "string"
        },
        {
          "name": "issuerUri",
          "type": "string"
        }
      ]
    },
    {
      "name": "revokeCredential",
      "docs": [
        "Revoke a credential",
        "Can be called by the original issuer or network admin",
        "",
        "# Arguments",
        "* `reason` - Reason for revocation (max 200 chars)",
        "",
        "# Events",
        "Emits `CredentialRevoked` and `CredentialStatusChanged` events"
      ],
      "discriminator": [
        38,
        123,
        95,
        95,
        223,
        158,
        169,
        87
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true
        },
        {
          "name": "network",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108,
                  95,
                  110,
                  101,
                  116,
                  119,
                  111,
                  114,
                  107
                ]
              }
            ]
          }
        },
        {
          "name": "issuer",
          "docs": [
            "The issuer account - required only when issuer is revoking",
            "When admin revokes, this should be the issuer who issued the credential"
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  115,
                  115,
                  117,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "credential.issuer",
                "account": "userCredential"
              }
            ]
          }
        },
        {
          "name": "holder",
          "docs": [
            "The wallet whose credential is being revoked"
          ]
        },
        {
          "name": "credential",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "holder"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "reason",
          "type": "string"
        }
      ]
    },
    {
      "name": "setIssuerActive",
      "docs": [
        "Activate or deactivate an issuer",
        "Only admin can call this",
        "",
        "# Arguments",
        "* `issuer_authority` - The issuer's authority pubkey",
        "* `is_active` - New issuer status",
        "",
        "# Events",
        "Emits `IssuerStatusChanged` event"
      ],
      "discriminator": [
        59,
        193,
        198,
        208,
        54,
        149,
        1,
        64
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "network",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108,
                  95,
                  110,
                  101,
                  116,
                  119,
                  111,
                  114,
                  107
                ]
              }
            ]
          }
        },
        {
          "name": "issuer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  115,
                  115,
                  117,
                  101,
                  114
                ]
              },
              {
                "kind": "arg",
                "path": "issuerAuthority"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "issuerAuthority",
          "type": "pubkey"
        },
        {
          "name": "isActive",
          "type": "bool"
        }
      ]
    },
    {
      "name": "setNetworkActive",
      "docs": [
        "Pause or unpause the network",
        "Only admin can call this",
        "",
        "# Arguments",
        "* `is_active` - New network status",
        "",
        "# Events",
        "Emits `NetworkStatusChanged` event"
      ],
      "discriminator": [
        103,
        196,
        245,
        150,
        172,
        250,
        101,
        215
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "network",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108,
                  95,
                  110,
                  101,
                  116,
                  119,
                  111,
                  114,
                  107
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "isActive",
          "type": "bool"
        }
      ]
    },
    {
      "name": "transferAdmin",
      "docs": [
        "Transfer network admin to a new authority",
        "Only current admin can call this",
        "",
        "# Events",
        "Emits `AdminTransferred` event"
      ],
      "discriminator": [
        42,
        242,
        66,
        106,
        228,
        10,
        111,
        156
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "newAdmin"
        },
        {
          "name": "network",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108,
                  95,
                  110,
                  101,
                  116,
                  119,
                  111,
                  114,
                  107
                ]
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "verifyCredential",
      "docs": [
        "Verify a credential on-chain",
        "Used by Transfer Hooks to verify holder credentials before transfers",
        "",
        "# Events",
        "Emits `CredentialVerified` event with validity status",
        "",
        "# Returns",
        "Updates `last_verified_at` timestamp"
      ],
      "discriminator": [
        139,
        189,
        60,
        127,
        32,
        241,
        162,
        134
      ],
      "accounts": [
        {
          "name": "holder",
          "docs": [
            "The wallet whose credential is being verified"
          ]
        },
        {
          "name": "credential",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  114,
                  101,
                  100,
                  101,
                  110,
                  116,
                  105,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "holder"
              }
            ]
          }
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "credentialIssuer",
      "discriminator": [
        16,
        249,
        215,
        21,
        210,
        77,
        230,
        142
      ]
    },
    {
      "name": "credentialNetwork",
      "discriminator": [
        206,
        4,
        89,
        211,
        48,
        169,
        178,
        54
      ]
    },
    {
      "name": "userCredential",
      "discriminator": [
        209,
        222,
        133,
        185,
        15,
        122,
        136,
        44
      ]
    }
  ],
  "events": [
    {
      "name": "adminTransferred",
      "discriminator": [
        255,
        147,
        182,
        5,
        199,
        217,
        38,
        179
      ]
    },
    {
      "name": "credentialClosed",
      "discriminator": [
        254,
        228,
        89,
        76,
        212,
        4,
        103,
        159
      ]
    },
    {
      "name": "credentialIssued",
      "discriminator": [
        194,
        216,
        28,
        159,
        89,
        29,
        72,
        177
      ]
    },
    {
      "name": "credentialRefreshed",
      "discriminator": [
        229,
        23,
        233,
        36,
        228,
        116,
        160,
        88
      ]
    },
    {
      "name": "credentialRevoked",
      "discriminator": [
        127,
        131,
        241,
        234,
        50,
        139,
        145,
        204
      ]
    },
    {
      "name": "credentialStatusChanged",
      "discriminator": [
        142,
        194,
        211,
        11,
        218,
        123,
        24,
        42
      ]
    },
    {
      "name": "credentialVerified",
      "discriminator": [
        242,
        32,
        25,
        117,
        249,
        65,
        220,
        214
      ]
    },
    {
      "name": "issuerRegistered",
      "discriminator": [
        98,
        108,
        156,
        224,
        9,
        0,
        195,
        21
      ]
    },
    {
      "name": "issuerStatusChanged",
      "discriminator": [
        130,
        171,
        24,
        46,
        255,
        61,
        237,
        157
      ]
    },
    {
      "name": "networkInitialized",
      "discriminator": [
        248,
        98,
        167,
        253,
        2,
        186,
        222,
        90
      ]
    },
    {
      "name": "networkStatusChanged",
      "discriminator": [
        174,
        66,
        151,
        67,
        152,
        149,
        157,
        73
      ]
    },
    {
      "name": "transferVerification",
      "discriminator": [
        169,
        142,
        189,
        148,
        184,
        130,
        61,
        196
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "networkNotActive",
      "msg": "Network is not active"
    },
    {
      "code": 6001,
      "name": "issuerNotAuthorized",
      "msg": "Issuer is not authorized"
    },
    {
      "code": 6002,
      "name": "issuerNotActive",
      "msg": "Issuer is not active"
    },
    {
      "code": 6003,
      "name": "credentialAlreadyExists",
      "msg": "Credential already exists for this holder"
    },
    {
      "code": 6004,
      "name": "credentialNotFound",
      "msg": "Credential not found"
    },
    {
      "code": 6005,
      "name": "credentialNotActive",
      "msg": "Credential is not active"
    },
    {
      "code": 6006,
      "name": "credentialExpired",
      "msg": "Credential has expired"
    },
    {
      "code": 6007,
      "name": "credentialRevoked",
      "msg": "Credential has been revoked"
    },
    {
      "code": 6008,
      "name": "invalidCredentialType",
      "msg": "Invalid credential type"
    },
    {
      "code": 6009,
      "name": "invalidExpiry",
      "msg": "Invalid expiry timestamp"
    },
    {
      "code": 6010,
      "name": "unauthorizedAdmin",
      "msg": "Unauthorized - only admin can perform this action"
    },
    {
      "code": 6011,
      "name": "unauthorizedIssuer",
      "msg": "Unauthorized - only issuer can perform this action"
    },
    {
      "code": 6012,
      "name": "nameTooLong",
      "msg": "Name too long"
    },
    {
      "code": 6013,
      "name": "uriTooLong",
      "msg": "URI too long"
    },
    {
      "code": 6014,
      "name": "reasonTooLong",
      "msg": "Reason too long"
    },
    {
      "code": 6015,
      "name": "issuerCannotIssueType",
      "msg": "Issuer cannot issue this credential type"
    },
    {
      "code": 6016,
      "name": "credentialStillActive",
      "msg": "Credential must be revoked or expired to close"
    },
    {
      "code": 6017,
      "name": "sameAdmin",
      "msg": "New admin cannot be the same as current admin"
    },
    {
      "code": 6018,
      "name": "networkAlreadyInState",
      "msg": "Network is already in this state"
    },
    {
      "code": 6019,
      "name": "issuerAlreadyInState",
      "msg": "Issuer is already in this state"
    }
  ],
  "types": [
    {
      "name": "adminTransferred",
      "docs": [
        "Event emitted when admin is transferred"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "previousAdmin",
            "docs": [
              "Previous admin"
            ],
            "type": "pubkey"
          },
          {
            "name": "newAdmin",
            "docs": [
              "New admin"
            ],
            "type": "pubkey"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "credentialClosed",
      "docs": [
        "Event emitted when credential account is closed"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "holder",
            "docs": [
              "Holder's public key"
            ],
            "type": "pubkey"
          },
          {
            "name": "credentialPda",
            "docs": [
              "Credential PDA"
            ],
            "type": "pubkey"
          },
          {
            "name": "rentReclaimed",
            "docs": [
              "Rent reclaimed in lamports"
            ],
            "type": "u64"
          },
          {
            "name": "closedBy",
            "docs": [
              "Closed by (holder or admin)"
            ],
            "type": "pubkey"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "credentialIssued",
      "docs": [
        "Event emitted when a credential is issued"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "holder",
            "docs": [
              "Holder's public key (DID subject)"
            ],
            "type": "pubkey"
          },
          {
            "name": "issuer",
            "docs": [
              "Issuer's public key"
            ],
            "type": "pubkey"
          },
          {
            "name": "credentialPda",
            "docs": [
              "Credential PDA"
            ],
            "type": "pubkey"
          },
          {
            "name": "credentialType",
            "docs": [
              "Type of credential issued"
            ],
            "type": "u8"
          },
          {
            "name": "expiresAt",
            "docs": [
              "Expiration timestamp"
            ],
            "type": "i64"
          },
          {
            "name": "metadataUri",
            "docs": [
              "Off-chain metadata URI (W3C VC JSON-LD)"
            ],
            "type": "string"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp of issuance"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "credentialIssuer",
      "docs": [
        "Credential Issuer account",
        "Represents an authorized entity that can issue credentials"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "authority",
            "docs": [
              "Issuer authority (wallet that controls this issuer)"
            ],
            "type": "pubkey"
          },
          {
            "name": "name",
            "docs": [
              "Issuer name (e.g., \"Hub KYC Provider\")"
            ],
            "type": "string"
          },
          {
            "name": "uri",
            "docs": [
              "Issuer website/info URI"
            ],
            "type": "string"
          },
          {
            "name": "credentialsIssued",
            "docs": [
              "Total credentials issued by this issuer"
            ],
            "type": "u64"
          },
          {
            "name": "activeCredentials",
            "docs": [
              "Total active credentials"
            ],
            "type": "u64"
          },
          {
            "name": "revokedCredentials",
            "docs": [
              "Total revoked credentials"
            ],
            "type": "u64"
          },
          {
            "name": "isActive",
            "docs": [
              "Is this issuer active/authorized"
            ],
            "type": "bool"
          },
          {
            "name": "canIssueKyc",
            "docs": [
              "Can issue KYC credentials"
            ],
            "type": "bool"
          },
          {
            "name": "canIssueAccredited",
            "docs": [
              "Can issue Accredited Investor credentials"
            ],
            "type": "bool"
          },
          {
            "name": "registeredAt",
            "docs": [
              "Registration timestamp"
            ],
            "type": "i64"
          },
          {
            "name": "bump",
            "docs": [
              "Bump for PDA derivation"
            ],
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "credentialNetwork",
      "docs": [
        "Network configuration account",
        "Stores global settings for the credential network"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "docs": [
              "Network admin authority"
            ],
            "type": "pubkey"
          },
          {
            "name": "name",
            "docs": [
              "Network name (e.g., \"Hub Credential Network\")"
            ],
            "type": "string"
          },
          {
            "name": "credentialFeeLamports",
            "docs": [
              "Fee for issuing credentials (in lamports)"
            ],
            "type": "u64"
          },
          {
            "name": "totalCredentialsIssued",
            "docs": [
              "Total credentials issued"
            ],
            "type": "u64"
          },
          {
            "name": "activeCredentials",
            "docs": [
              "Total active credentials"
            ],
            "type": "u64"
          },
          {
            "name": "totalIssuers",
            "docs": [
              "Total registered issuers"
            ],
            "type": "u64"
          },
          {
            "name": "isActive",
            "docs": [
              "Network status"
            ],
            "type": "bool"
          },
          {
            "name": "createdAt",
            "docs": [
              "Created timestamp"
            ],
            "type": "i64"
          },
          {
            "name": "bump",
            "docs": [
              "Bump for PDA derivation"
            ],
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "credentialRefreshed",
      "docs": [
        "Event emitted when a credential is refreshed"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "holder",
            "docs": [
              "Holder's public key"
            ],
            "type": "pubkey"
          },
          {
            "name": "credentialPda",
            "docs": [
              "Credential PDA"
            ],
            "type": "pubkey"
          },
          {
            "name": "refreshedBy",
            "docs": [
              "Issuer who refreshed"
            ],
            "type": "pubkey"
          },
          {
            "name": "previousExpiry",
            "docs": [
              "Previous expiration timestamp"
            ],
            "type": "i64"
          },
          {
            "name": "newExpiry",
            "docs": [
              "New expiration timestamp"
            ],
            "type": "i64"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp of refresh"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "credentialRevoked",
      "docs": [
        "Event emitted when a credential is revoked"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "holder",
            "docs": [
              "Holder's public key"
            ],
            "type": "pubkey"
          },
          {
            "name": "credentialPda",
            "docs": [
              "Credential PDA"
            ],
            "type": "pubkey"
          },
          {
            "name": "revokedBy",
            "docs": [
              "Authority who revoked (issuer or admin)"
            ],
            "type": "pubkey"
          },
          {
            "name": "reason",
            "docs": [
              "Reason for revocation"
            ],
            "type": "string"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp of revocation"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "credentialStatus",
      "docs": [
        "Credential Status"
      ],
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "active"
          },
          {
            "name": "expired"
          },
          {
            "name": "revoked"
          },
          {
            "name": "suspended"
          }
        ]
      }
    },
    {
      "name": "credentialStatusChanged",
      "docs": [
        "Event emitted when a credential status changes"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "holder",
            "docs": [
              "Holder's public key"
            ],
            "type": "pubkey"
          },
          {
            "name": "credentialPda",
            "docs": [
              "Credential PDA"
            ],
            "type": "pubkey"
          },
          {
            "name": "previousStatus",
            "docs": [
              "Previous status (0=Active, 1=Expired, 2=Revoked, 3=Suspended)"
            ],
            "type": "u8"
          },
          {
            "name": "newStatus",
            "docs": [
              "New status"
            ],
            "type": "u8"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp of change"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "credentialType",
      "docs": [
        "Credential Types for Real Estate Tokenization"
      ],
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "kycBasic"
          },
          {
            "name": "kycFull"
          },
          {
            "name": "accreditedInvestor"
          },
          {
            "name": "qualifiedPurchaser"
          },
          {
            "name": "brazilianCpf"
          },
          {
            "name": "brazilianCnpj"
          }
        ]
      }
    },
    {
      "name": "credentialVerified",
      "docs": [
        "Event emitted when a credential is verified"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "holder",
            "docs": [
              "Holder's public key"
            ],
            "type": "pubkey"
          },
          {
            "name": "credentialPda",
            "docs": [
              "Credential PDA"
            ],
            "type": "pubkey"
          },
          {
            "name": "isValid",
            "docs": [
              "Whether the credential is valid"
            ],
            "type": "bool"
          },
          {
            "name": "reason",
            "docs": [
              "Reason if invalid"
            ],
            "type": "string"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp of verification"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "issuerRegistered",
      "docs": [
        "Event emitted when a new issuer is registered"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "authority",
            "docs": [
              "Issuer authority public key"
            ],
            "type": "pubkey"
          },
          {
            "name": "name",
            "docs": [
              "Issuer name"
            ],
            "type": "string"
          },
          {
            "name": "uri",
            "docs": [
              "Issuer metadata URI"
            ],
            "type": "string"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp of registration"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "issuerStatusChanged",
      "docs": [
        "Event emitted when issuer status changes"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "authority",
            "docs": [
              "Issuer authority"
            ],
            "type": "pubkey"
          },
          {
            "name": "previousStatus",
            "docs": [
              "Previous status"
            ],
            "type": "bool"
          },
          {
            "name": "newStatus",
            "docs": [
              "New status"
            ],
            "type": "bool"
          },
          {
            "name": "changedBy",
            "docs": [
              "Changed by (admin)"
            ],
            "type": "pubkey"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "networkInitialized",
      "docs": [
        "Event emitted when the credential network is initialized"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "docs": [
              "Admin who initialized the network"
            ],
            "type": "pubkey"
          },
          {
            "name": "name",
            "docs": [
              "Network name"
            ],
            "type": "string"
          },
          {
            "name": "credentialFeeLamports",
            "docs": [
              "Credential fee in lamports"
            ],
            "type": "u64"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp of initialization"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "networkStatusChanged",
      "docs": [
        "Event emitted when network status changes"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "docs": [
              "Admin who changed status"
            ],
            "type": "pubkey"
          },
          {
            "name": "previousStatus",
            "docs": [
              "Previous status"
            ],
            "type": "bool"
          },
          {
            "name": "newStatus",
            "docs": [
              "New status"
            ],
            "type": "bool"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "transferVerification",
      "docs": [
        "Event emitted for Transfer Hook verification"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "from",
            "docs": [
              "Source wallet"
            ],
            "type": "pubkey"
          },
          {
            "name": "to",
            "docs": [
              "Destination wallet"
            ],
            "type": "pubkey"
          },
          {
            "name": "mint",
            "docs": [
              "Token mint"
            ],
            "type": "pubkey"
          },
          {
            "name": "amount",
            "docs": [
              "Amount being transferred"
            ],
            "type": "u64"
          },
          {
            "name": "allowed",
            "docs": [
              "Whether transfer was allowed"
            ],
            "type": "bool"
          },
          {
            "name": "reason",
            "docs": [
              "Reason if blocked"
            ],
            "type": "string"
          },
          {
            "name": "timestamp",
            "docs": [
              "Timestamp of verification"
            ],
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "userCredential",
      "docs": [
        "User Credential Account",
        "Stores the on-chain credential for a wallet",
        "This is what the Transfer Hook checks"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "holder",
            "docs": [
              "The wallet this credential belongs to"
            ],
            "type": "pubkey"
          },
          {
            "name": "issuer",
            "docs": [
              "The issuer who issued this credential"
            ],
            "type": "pubkey"
          },
          {
            "name": "credentialType",
            "docs": [
              "Type of credential"
            ],
            "type": {
              "defined": {
                "name": "credentialType"
              }
            }
          },
          {
            "name": "status",
            "docs": [
              "Current status"
            ],
            "type": {
              "defined": {
                "name": "credentialStatus"
              }
            }
          },
          {
            "name": "issuedAt",
            "docs": [
              "When the credential was issued"
            ],
            "type": "i64"
          },
          {
            "name": "expiresAt",
            "docs": [
              "When the credential expires (0 = never)"
            ],
            "type": "i64"
          },
          {
            "name": "lastVerifiedAt",
            "docs": [
              "When the credential was last verified/refreshed"
            ],
            "type": "i64"
          },
          {
            "name": "metadataUri",
            "docs": [
              "URI to off-chain metadata (encrypted PII hash, etc.)"
            ],
            "type": "string"
          },
          {
            "name": "revocationReason",
            "docs": [
              "Revocation reason (if revoked)"
            ],
            "type": "string"
          },
          {
            "name": "version",
            "docs": [
              "Credential version (for upgrades)"
            ],
            "type": "u8"
          },
          {
            "name": "bump",
            "docs": [
              "Bump for PDA derivation"
            ],
            "type": "u8"
          }
        ]
      }
    }
  ]
};
