var pi = Object.defineProperty;
var fi = (t, r, a) => r in t ? pi(t, r, { enumerable: !0, configurable: !0, writable: !0, value: a }) : t[r] = a;
var Je = (t, r, a) => fi(t, typeof r != "symbol" ? r + "" : r, a);
import { jsx as e, jsxs as i, Fragment as $ } from "react/jsx-runtime";
import { useState as A, useRef as fe, useCallback as V, useEffect as ie, createContext as vi, useContext as mi, useMemo as Me } from "react";
import { PublicKey as Y } from "@solana/web3.js";
import { useWallet as yi } from "@solana/wallet-adapter-react";
const f = {
  KycBasic: "kycBasic",
  KycFull: "kycFull",
  AccreditedInvestor: "accreditedInvestor",
  QualifiedPurchaser: "qualifiedPurchaser",
  BrazilianCpf: "brazilianCpf",
  BrazilianCnpj: "brazilianCnpj"
}, C = {
  Active: "active",
  Expired: "expired",
  Revoked: "revoked",
  Suspended: "suspended"
};
function Ae(t, r = "devnet") {
  const a = typeof t == "string" ? t : t.toBase58();
  return `did:sol:${r}:${a}`;
}
function at(t) {
  const r = t.match(/^did:sol:(localnet|devnet|mainnet-beta):([A-HJ-NP-Za-km-z1-9]+)$/);
  return r ? {
    network: r[1],
    publicKey: r[2]
  } : null;
}
const ae = new Y("FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt"), Be = new TextEncoder(), gi = Be.encode("credential"), bi = Be.encode("credential_network"), _i = Be.encode("issuer"), Ni = new Uint8Array([209, 222, 133, 185, 15, 122, 136, 44]);
function Ci(t, r = ae) {
  const a = typeof t == "string" ? new Y(t) : t;
  return Y.findProgramAddressSync(
    [gi, a.toBuffer()],
    r
  );
}
function nt(t = ae) {
  return Y.findProgramAddressSync([bi], t);
}
function ct(t, r = ae) {
  const a = typeof t == "string" ? new Y(t) : t;
  return Y.findProgramAddressSync(
    [_i, a.toBuffer()],
    r
  );
}
function wi(t) {
  return [
    f.KycBasic,
    f.KycFull,
    f.AccreditedInvestor,
    f.QualifiedPurchaser,
    f.BrazilianCpf,
    f.BrazilianCnpj
  ][t] || f.KycBasic;
}
function ki(t) {
  return [
    C.Active,
    C.Expired,
    C.Revoked,
    C.Suspended
  ][t] || C.Active;
}
function xe(t, r) {
  const a = new DataView(t.buffer, t.byteOffset + r, 8), n = a.getUint32(0, !0);
  return a.getInt32(4, !0) * 4294967296 + n;
}
function qe(t, r) {
  return new DataView(t.buffer, t.byteOffset + r, 4).getUint32(0, !0);
}
function xi(t, r) {
  if (t.length !== r.length) return !1;
  for (let a = 0; a < t.length; a++)
    if (t[a] !== r[a]) return !1;
  return !0;
}
function Mi(t) {
  try {
    const r = t.slice(0, 8);
    if (!xi(r, Ni))
      return null;
    let a = 8;
    const n = new Y(t.slice(a, a + 32));
    a += 32;
    const c = new Y(t.slice(a, a + 32));
    a += 32;
    const s = t[a];
    a += 1;
    const y = t[a];
    a += 1;
    const v = xe(t, a);
    a += 8;
    const _ = xe(t, a);
    a += 8;
    const o = xe(t, a);
    a += 8;
    const w = qe(t, a);
    a += 4;
    const b = t.slice(a, a + w), k = new TextDecoder().decode(b);
    a += w;
    const N = qe(t, a);
    a += 4;
    const E = t.slice(a, a + N), B = new TextDecoder().decode(E);
    a += N;
    const P = t[a];
    a += 1;
    const x = t[a];
    return {
      holder: n,
      issuer: c,
      credentialType: wi(s),
      status: ki(y),
      issuedAt: v,
      expiresAt: _,
      lastVerifiedAt: o,
      metadataUri: k,
      revocationReason: B,
      version: P,
      bump: x
    };
  } catch (r) {
    return console.error("Failed to decode credential account:", r), null;
  }
}
async function Se(t, r, a = ae) {
  try {
    const [n] = Ci(r, a), c = await t.getAccountInfo(n);
    return !c || !c.data ? null : Mi(c.data);
  } catch (n) {
    return console.error("Failed to fetch credential:", n), null;
  }
}
function st(t) {
  if (!t) return !1;
  const r = Math.floor(Date.now() / 1e3);
  return !(t.status !== C.Active || t.expiresAt > 0 && t.expiresAt < r);
}
function dt(t, r) {
  return t ? r ? t.credentialType === r : !0 : !1;
}
async function Ee(t, r, a, n = ae) {
  try {
    const c = await Se(t, r, n);
    if (!c)
      return {
        isValid: !1,
        exists: !1,
        credential: null,
        reason: "not_found"
      };
    const s = Math.floor(Date.now() / 1e3);
    return c.status === C.Revoked ? {
      isValid: !1,
      exists: !0,
      credential: c,
      reason: "revoked"
    } : c.status === C.Suspended ? {
      isValid: !1,
      exists: !0,
      credential: c,
      reason: "suspended"
    } : c.status === C.Expired ? {
      isValid: !1,
      exists: !0,
      credential: c,
      reason: "expired"
    } : c.expiresAt > 0 && c.expiresAt < s ? {
      isValid: !1,
      exists: !0,
      credential: c,
      reason: "expired"
    } : a && c.credentialType !== a ? {
      isValid: !1,
      exists: !0,
      credential: c,
      reason: "invalid_type"
    } : {
      isValid: !0,
      exists: !0,
      credential: c
    };
  } catch (c) {
    return {
      isValid: !1,
      exists: !1,
      credential: null,
      error: c instanceof Error ? c.message : "Unknown error"
    };
  }
}
async function lt(t, r, a, n = ae) {
  return (await Ee(t, r, a, n)).isValid;
}
function Ze(t) {
  if (!t) return 0;
  if (t.expiresAt === 0) return 1 / 0;
  const r = Math.floor(Date.now() / 1e3), a = t.expiresAt - r;
  return a <= 0 ? 0 : Math.ceil(a / (3600 * 24));
}
function Si(t, r = 30) {
  if (!t) return !1;
  const a = Ze(t);
  return a > 0 && a <= r;
}
function ot(t, r = "devnet") {
  const a = typeof t == "string" ? t : t.toBase58();
  return `did:sol:${r}:${a}`;
}
function ht(t) {
  const r = t.match(/^did:sol:(localnet|devnet|mainnet-beta):([A-HJ-NP-Za-km-z1-9]+)$/);
  return r ? {
    network: r[1],
    publicKey: r[2]
  } : null;
}
class ve {
  constructor(r) {
    Je(this, "value");
    this.value = typeof r == "string" ? parseInt(r, 10) : r;
  }
  toNumber() {
    return this.value;
  }
  toString() {
    return this.value.toString();
  }
}
const Ai = new Y("FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt"), Ye = {
  credential: null,
  loading: !1,
  error: null,
  isVerified: !1,
  currentStep: "connect"
}, Xe = vi(void 0);
function ut({ children: t, config: r, wallet: a, connection: n }) {
  const [c, s] = A(Ye), [y, v] = A(!1), [_, o] = A(null), w = fe(!1), b = fe(null), k = r.programId ? new Y(r.programId) : Ai, N = V(async () => {
    if (!a.publicKey)
      return s((u) => ({ ...u, error: "Wallet not connected", currentStep: "connect" })), null;
    const I = a.publicKey.toBase58();
    if (w.current && b.current === I)
      return console.log("Fetch already in progress, skipping duplicate request"), c.credential;
    w.current = !0, b.current = I, s((u) => ({ ...u, loading: !0, error: null, currentStep: "checking" }));
    try {
      const u = await Se(n, a.publicKey, k);
      if (u) {
        let p;
        if (r.apiEndpoint)
          try {
            const W = await fetch(
              `${r.apiEndpoint}/api/credentials/${a.publicKey.toBase58()}/vc`
            );
            if (W.ok) {
              const O = await W.json();
              O.success && (p = {
                verifiableCredential: O.verifiableCredential,
                didDocument: O.didDocument,
                credentialPDA: O.credentialPDA,
                signature: O.signature
              });
            }
          } catch {
            console.log("VC fetch failed, using on-chain data only");
          }
        const g = He(u, a.publicKey, r.network, p), F = Math.floor(Date.now() / 1e3), K = g.status === C.Active && g.expiresAt.toNumber() > F;
        return s({
          credential: g,
          loading: !1,
          error: null,
          isVerified: K,
          currentStep: K ? "success" : "identity"
        }), K && r.onSuccess && r.onSuccess(g), w.current = !1, g;
      }
      if (r.apiEndpoint) {
        const p = await fetch(
          `${r.apiEndpoint}/api/credentials/${a.publicKey.toBase58()}`
        );
        if (p.ok) {
          const g = await p.json();
          if (g.success && g.credential) {
            const F = g.verifiableCredential ? {
              verifiableCredential: g.verifiableCredential,
              didDocument: g.didDocument,
              credentialPDA: g.credential.publicKey
            } : void 0, K = Bi(g.credential, a.publicKey, r.network, F), W = Math.floor(Date.now() / 1e3), O = K.status === C.Active && K.expiresAt.toNumber() > W;
            return s({
              credential: K,
              loading: !1,
              error: null,
              isVerified: O,
              currentStep: O ? "success" : "identity"
            }), O && r.onSuccess && r.onSuccess(K), w.current = !1, K;
          }
        }
      }
      return s({
        credential: null,
        loading: !1,
        error: null,
        isVerified: !1,
        currentStep: "identity"
      }), w.current = !1, null;
    } catch (u) {
      const p = u instanceof Error ? u.message : "Failed to fetch credential";
      return s((g) => ({
        ...g,
        loading: !1,
        error: p,
        currentStep: "error"
      })), r.onError && u instanceof Error && r.onError(u), w.current = !1, null;
    }
  }, [a.publicKey, n, k, r, c.credential]), E = V(async (I) => {
    if (!a.publicKey)
      return s((u) => ({ ...u, error: "Wallet not connected", currentStep: "connect" })), null;
    s((u) => ({ ...u, loading: !0, error: null, currentStep: "checking" }));
    try {
      const u = await Se(n, a.publicKey, k);
      if (u) {
        const p = He(u, a.publicKey, r.network, I), g = Math.floor(Date.now() / 1e3), F = p.status === C.Active && p.expiresAt.toNumber() > g;
        return s({
          credential: p,
          loading: !1,
          error: null,
          isVerified: F,
          currentStep: F ? "success" : "identity"
        }), F && r.onSuccess && r.onSuccess(p), p;
      }
      return I.verifiableCredential && s((p) => ({
        ...p,
        loading: !1,
        error: null,
        currentStep: "success"
      })), null;
    } catch (u) {
      const p = u instanceof Error ? u.message : "Failed to fetch credential";
      return s((g) => ({
        ...g,
        loading: !1,
        error: p,
        currentStep: "error"
      })), r.onError && u instanceof Error && r.onError(u), null;
    }
  }, [a.publicKey, n, k, r]), B = V(async () => {
    if (!a.publicKey || !c.credential)
      return !1;
    try {
      if (r.apiEndpoint) {
        const u = await fetch(`${r.apiEndpoint}/api/credentials/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userWallet: a.publicKey.toBase58(),
            requiredType: r.requiredCredentialType
          })
        });
        if (u.ok) {
          const p = await u.json();
          if (p.success && p.isValid)
            return await N(), !0;
        }
      }
      const I = await N();
      if (I) {
        const u = Math.floor(Date.now() / 1e3);
        return I.status === C.Active && I.expiresAt.toNumber() > u;
      }
      return !1;
    } catch (I) {
      const u = I instanceof Error ? I.message : "Verification failed";
      return s((p) => ({ ...p, error: u })), !1;
    }
  }, [a.publicKey, c.credential, N, r]), P = V(
    async (I) => {
      if (!a.publicKey)
        throw new Error("Wallet not connected");
      s((u) => ({ ...u, loading: !0, currentStep: "processing" }));
      try {
        if (!r.apiEndpoint)
          throw new Error("API endpoint not configured");
        const u = await fetch(`${r.apiEndpoint}/api/kyc/session`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            walletAddress: a.publicKey.toBase58(),
            credentialType: r.requiredCredentialType || f.KycBasic
          })
        });
        if (!u.ok)
          throw new Error("Failed to create KYC session");
        const p = await u.json();
        o({
          sessionId: p.sessionId,
          email: I,
          status: "in_progress"
        }), s((g) => ({ ...g, loading: !1, currentStep: "identity" }));
      } catch (u) {
        const p = u instanceof Error ? u.message : "Failed to start KYC";
        throw s((g) => ({
          ...g,
          loading: !1,
          error: p,
          currentStep: "error"
        })), u;
      }
    },
    [a.publicKey, r]
  ), x = V(
    async (I) => {
      if (!(_ != null && _.sessionId))
        throw new Error("No active KYC session");
      s((u) => ({ ...u, loading: !0, currentStep: "issuing" }));
      try {
        if (!r.apiEndpoint)
          throw new Error("API endpoint not configured");
        await fetch(`${r.apiEndpoint}/api/kyc/session/${_.sessionId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verificationCode: I })
        });
        const u = await fetch(
          `${r.apiEndpoint}/api/kyc/session/${_.sessionId}/submit`,
          {
            method: "POST"
          }
        );
        if (!u.ok) {
          const p = await u.json();
          throw new Error(p.error || "Verification failed");
        }
        o((p) => p ? { ...p, status: "completed" } : null), await N(), s((p) => ({ ...p, loading: !1, currentStep: "success" }));
      } catch (u) {
        const p = u instanceof Error ? u.message : "Verification failed";
        throw s((g) => ({
          ...g,
          loading: !1,
          error: p,
          currentStep: "error"
        })), u;
      }
    },
    [_, r, N]
  ), d = V(() => {
    o(null), s((I) => ({ ...I, currentStep: "identity", error: null }));
  }, []), h = V(
    async (I) => {
      if (!a.publicKey)
        return s((u) => ({ ...u, error: "Wallet not connected" })), null;
      if (!r.apiEndpoint)
        return s((u) => ({ ...u, error: "API endpoint not configured" })), null;
      s((u) => ({ ...u, loading: !0, error: null }));
      try {
        const u = await fetch(`${r.apiEndpoint}/api/kyc/session`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            walletAddress: a.publicKey.toBase58(),
            credentialType: I
          })
        });
        if (!u.ok) {
          const g = await u.json();
          throw new Error(g.error || "Failed to create KYC session");
        }
        const p = await u.json();
        return o({
          sessionId: p.sessionId,
          status: "pending"
        }), s((g) => ({ ...g, loading: !1, currentStep: "identity" })), p.sessionId;
      } catch (u) {
        const p = u instanceof Error ? u.message : "Failed to create session";
        return s((g) => ({ ...g, loading: !1, error: p })), null;
      }
    },
    [a.publicKey, r.apiEndpoint]
  ), S = V(
    async (I, u) => {
      if (!r.apiEndpoint)
        return s((p) => ({ ...p, error: "API endpoint not configured" })), !1;
      s((p) => ({ ...p, loading: !0, error: null }));
      try {
        const p = await fetch(`${r.apiEndpoint}/api/kyc/session/${I}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(u)
        });
        if (!p.ok) {
          const g = await p.json();
          throw new Error(g.error || "Failed to update session data");
        }
        return o((g) => g ? { ...g, status: "in_progress" } : null), s((g) => ({ ...g, loading: !1 })), !0;
      } catch (p) {
        const g = p instanceof Error ? p.message : "Failed to update session";
        return s((F) => ({ ...F, loading: !1, error: g })), !1;
      }
    },
    [r.apiEndpoint]
  ), U = V(
    async (I) => {
      var u, p;
      if (!r.apiEndpoint)
        return { success: !1, error: "API endpoint not configured" };
      s((g) => ({ ...g, loading: !0, error: null, currentStep: "issuing" }));
      try {
        const g = await fetch(`${r.apiEndpoint}/api/kyc/session/${I}/submit`, {
          method: "POST"
        }), F = await g.json();
        if (!g.ok || !F.success)
          throw new Error(F.error || ((p = (u = F.session) == null ? void 0 : u.verificationResult) == null ? void 0 : p.reason) || "Verification failed");
        const K = F.session, W = K == null ? void 0 : K.verificationResult;
        if (!(W != null && W.passed))
          throw new Error((W == null ? void 0 : W.reason) || "Verification failed");
        return o((O) => O ? { ...O, status: "completed" } : null), W.verifiableCredential ? await E({
          verifiableCredential: W.verifiableCredential,
          didDocument: W.didDocument,
          credentialPDA: W.credentialPDA,
          signature: W.credentialSignature
        }) : await N(), s((O) => ({ ...O, loading: !1, currentStep: "success" })), {
          success: !0,
          verifiableCredential: W.verifiableCredential,
          didDocument: W.didDocument,
          credentialPDA: W.credentialPDA,
          signature: W.credentialSignature,
          holderDid: W.holderDid
        };
      } catch (g) {
        const F = g instanceof Error ? g.message : "Verification failed";
        return s((K) => ({ ...K, loading: !1, error: F, currentStep: "error" })), { success: !1, error: F };
      }
    },
    [r.apiEndpoint, N, E]
  ), R = V(
    (I) => !(!c.credential || !c.isVerified || I && c.credential.credentialType !== I),
    [c.credential, c.isVerified]
  ), l = V(() => a.publicKey ? Ae(a.publicKey, r.network) : null, [a.publicKey, r.network]), T = V(() => {
    v(!0);
  }, []), j = V(() => {
    v(!1), r.onClose && r.onClose();
  }, [r]), H = V((I) => {
    s((u) => ({ ...u, currentStep: I }));
  }, []);
  return ie(() => {
    a.publicKey ? N() : (s(Ye), o(null));
  }, [a.publicKey]), /* @__PURE__ */ e(
    Xe.Provider,
    {
      value: {
        state: c,
        config: r,
        kycSession: _,
        wallet: a,
        fetchCredential: N,
        fetchCredentialWithVC: E,
        verifyCredential: B,
        startKYCSession: P,
        submitVerificationCode: x,
        cancelKYCSession: d,
        createKYCSession: h,
        updateKYCSessionData: S,
        submitKYCSession: U,
        hasValidCredential: R,
        getCredentialDID: l,
        openModal: T,
        closeModal: j,
        isModalOpen: y,
        setStep: H
      },
      children: t
    }
  );
}
function le() {
  const t = mi(Xe);
  if (!t)
    throw new Error("useCredential must be used within a CredentialProvider");
  return t;
}
function He(t, r, a, n) {
  const c = Ae(r, a);
  return {
    holder: t.holder,
    issuer: t.issuer,
    credentialType: t.credentialType,
    status: t.status,
    issuedAt: new ve(t.issuedAt),
    expiresAt: new ve(t.expiresAt),
    lastVerifiedAt: new ve(t.lastVerifiedAt),
    metadataUri: t.metadataUri,
    revocationReason: t.revocationReason || null,
    version: t.version,
    bump: t.bump,
    did: c,
    verifiableCredential: n == null ? void 0 : n.verifiableCredential,
    didDocument: n == null ? void 0 : n.didDocument,
    credentialPDA: n == null ? void 0 : n.credentialPDA,
    issuanceSignature: n == null ? void 0 : n.signature
  };
}
function Bi(t, r, a, n) {
  const c = Ae(r, a);
  return {
    holder: new Y(t.user || t.holder || r.toBase58()),
    issuer: new Y(t.issuer),
    credentialType: t.credentialType,
    status: t.status,
    issuedAt: new ve(t.issuedAt),
    expiresAt: new ve(t.expiresAt),
    lastVerifiedAt: new ve(t.issuedAt),
    metadataUri: t.metadata || t.metadataUri || "",
    revocationReason: null,
    version: 1,
    bump: 0,
    did: c,
    verifiableCredential: n == null ? void 0 : n.verifiableCredential,
    didDocument: n == null ? void 0 : n.didDocument,
    credentialPDA: (n == null ? void 0 : n.credentialPDA) || t.publicKey,
    issuanceSignature: n == null ? void 0 : n.signature
  };
}
const X = {
  Camera: () => /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("path", { d: "M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" }),
    /* @__PURE__ */ e("circle", { cx: "12", cy: "13", r: "4" })
  ] }),
  Check: () => /* @__PURE__ */ e("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", children: /* @__PURE__ */ e("path", { d: "M5 12l5 5L20 7", strokeLinecap: "round", strokeLinejoin: "round" }) }),
  AlertCircle: () => /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "12", r: "10" }),
    /* @__PURE__ */ e("path", { d: "M12 8v4m0 4h.01", strokeLinecap: "round" })
  ] }),
  Refresh: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("path", { d: "M23 4v6h-6M1 20v-6h6", strokeLinecap: "round", strokeLinejoin: "round" }),
    /* @__PURE__ */ e("path", { d: "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15", strokeLinecap: "round", strokeLinejoin: "round" })
  ] })
};
function Ei({
  onCapture: t,
  onError: r,
  onStatusChange: a,
  autoStart: n = !1,
  captureDelay: c = 3e3,
  showGuide: s = !0
}) {
  const y = fe(null), v = fe(null), _ = fe(null), [o, w] = A("idle"), [b, k] = A(null), [N, E] = A(null), [B, P] = A(null), x = V((l) => {
    w(l), a == null || a(l);
  }, [a]), d = V(() => {
    _.current && (_.current.getTracks().forEach((l) => l.stop()), _.current = null), y.current && (y.current.srcObject = null);
  }, []), h = V(async () => {
    try {
      x("requesting_permission"), P(null);
      const l = {
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: !1
      }, T = await navigator.mediaDevices.getUserMedia(l);
      _.current = T, y.current && (y.current.srcObject = T, await y.current.play(), x("ready"));
    } catch (l) {
      const T = l instanceof Error ? l.message : "Failed to access camera";
      P(T), x("error"), r(T);
    }
  }, [x, r]), S = V(() => {
    if (!y.current || !v.current) {
      r("Camera not initialized");
      return;
    }
    x("capturing");
    const l = y.current, T = v.current, j = T.getContext("2d");
    if (!j) {
      r("Failed to get canvas context");
      return;
    }
    T.width = l.videoWidth, T.height = l.videoHeight, j.translate(T.width, 0), j.scale(-1, 1), j.drawImage(l, 0, 0), j.setTransform(1, 0, 0, 1, 0, 0);
    const H = T.toDataURL("image/jpeg", 0.9);
    E(H), x("processing"), setTimeout(() => {
      d(), x("completed");
      const I = {
        imageData: H,
        timestamp: Date.now(),
        deviceInfo: navigator.userAgent
      };
      t(I);
    }, 1e3);
  }, [x, t, r, d]), U = V(() => {
    if (o !== "ready") return;
    x("countdown");
    let l = Math.ceil(c / 1e3);
    k(l);
    const T = setInterval(() => {
      l -= 1, l <= 0 ? (clearInterval(T), k(null), S()) : k(l);
    }, 1e3);
  }, [o, c, x, S]), R = V(() => {
    E(null), P(null), k(null), x("idle"), h();
  }, [x, h]);
  return ie(() => (n && h(), () => {
    d();
  }), []), /* @__PURE__ */ i("div", { className: "cid-facial-capture", children: [
    /* @__PURE__ */ i("div", { className: "cid-facial-viewport", children: [
      N ? /* @__PURE__ */ e(
        "img",
        {
          src: N,
          alt: "Captured face",
          className: "cid-facial-captured-image"
        }
      ) : /* @__PURE__ */ i($, { children: [
        /* @__PURE__ */ e(
          "video",
          {
            ref: y,
            autoPlay: !0,
            playsInline: !0,
            muted: !0,
            className: "cid-facial-video",
            style: { transform: "scaleX(-1)" }
          }
        ),
        s && o === "ready" && /* @__PURE__ */ e("div", { className: "cid-facial-guide", children: /* @__PURE__ */ e("div", { className: "cid-facial-oval" }) })
      ] }),
      /* @__PURE__ */ e("canvas", { ref: v, style: { display: "none" } }),
      b !== null && /* @__PURE__ */ e("div", { className: "cid-facial-countdown", children: /* @__PURE__ */ e("span", { children: b }) }),
      o === "idle" && /* @__PURE__ */ i("div", { className: "cid-facial-overlay cid-facial-overlay--idle", children: [
        /* @__PURE__ */ e("div", { className: "cid-facial-icon", children: /* @__PURE__ */ e(X.Camera, {}) }),
        /* @__PURE__ */ e("p", { children: "Camera ready to start" })
      ] }),
      o === "requesting_permission" && /* @__PURE__ */ i("div", { className: "cid-facial-overlay cid-facial-overlay--loading", children: [
        /* @__PURE__ */ e("div", { className: "cid-spinner" }),
        /* @__PURE__ */ e("p", { children: "Requesting camera access..." })
      ] }),
      o === "capturing" && /* @__PURE__ */ e("div", { className: "cid-facial-overlay cid-facial-overlay--capturing", children: /* @__PURE__ */ e("div", { className: "cid-facial-flash" }) }),
      o === "processing" && /* @__PURE__ */ i("div", { className: "cid-facial-overlay cid-facial-overlay--processing", children: [
        /* @__PURE__ */ e("div", { className: "cid-spinner" }),
        /* @__PURE__ */ e("p", { children: "Processing facial data..." })
      ] }),
      o === "completed" && /* @__PURE__ */ i("div", { className: "cid-facial-overlay cid-facial-overlay--success", children: [
        /* @__PURE__ */ e("div", { className: "cid-facial-icon cid-facial-icon--success", children: /* @__PURE__ */ e(X.Check, {}) }),
        /* @__PURE__ */ e("p", { children: "Capture successful" })
      ] }),
      o === "error" && /* @__PURE__ */ i("div", { className: "cid-facial-overlay cid-facial-overlay--error", children: [
        /* @__PURE__ */ e("div", { className: "cid-facial-icon cid-facial-icon--error", children: /* @__PURE__ */ e(X.AlertCircle, {}) }),
        /* @__PURE__ */ e("p", { children: B || "An error occurred" })
      ] })
    ] }),
    s && (o === "ready" || o === "countdown") && /* @__PURE__ */ i("div", { className: "cid-facial-instructions", children: [
      /* @__PURE__ */ i("span", { children: [
        /* @__PURE__ */ e(X.Check, {}),
        " Good lighting"
      ] }),
      /* @__PURE__ */ i("span", { children: [
        /* @__PURE__ */ e(X.Check, {}),
        " Face the camera"
      ] }),
      /* @__PURE__ */ i("span", { children: [
        /* @__PURE__ */ e(X.Check, {}),
        " Remove glasses"
      ] })
    ] }),
    /* @__PURE__ */ i("div", { className: "cid-facial-actions", children: [
      o === "idle" && /* @__PURE__ */ i(
        "button",
        {
          type: "button",
          className: "cid-btn cid-btn--primary cid-btn--full",
          onClick: h,
          children: [
            /* @__PURE__ */ e(X.Camera, {}),
            " Start Camera"
          ]
        }
      ),
      o === "ready" && /* @__PURE__ */ i(
        "button",
        {
          type: "button",
          className: "cid-btn cid-btn--primary cid-btn--full",
          onClick: U,
          children: [
            /* @__PURE__ */ e(X.Camera, {}),
            " Capture Photo"
          ]
        }
      ),
      o === "error" && /* @__PURE__ */ i(
        "button",
        {
          type: "button",
          className: "cid-btn cid-btn--secondary cid-btn--full",
          onClick: R,
          children: [
            /* @__PURE__ */ e(X.Refresh, {}),
            " Try Again"
          ]
        }
      ),
      o === "completed" && /* @__PURE__ */ i(
        "button",
        {
          type: "button",
          className: "cid-btn cid-btn--secondary cid-btn--full",
          onClick: R,
          children: [
            /* @__PURE__ */ e(X.Refresh, {}),
            " Retake Photo"
          ]
        }
      )
    ] })
  ] });
}
function ei(t) {
  var r, a, n = "";
  if (typeof t == "string" || typeof t == "number") n += t;
  else if (typeof t == "object") if (Array.isArray(t)) {
    var c = t.length;
    for (r = 0; r < c; r++) t[r] && (a = ei(t[r])) && (n && (n += " "), n += a);
  } else for (a in t) t[a] && (n && (n += " "), n += a);
  return n;
}
function L() {
  for (var t, r, a = 0, n = "", c = arguments.length; a < c; a++) (t = arguments[a]) && (r = ei(t)) && (n && (n += " "), n += r);
  return n;
}
const m = {
  Close: () => /* @__PURE__ */ e("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M18 6L6 18M6 6l12 12", strokeLinecap: "round", strokeLinejoin: "round" }) }),
  Check: () => /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", children: /* @__PURE__ */ e("path", { d: "M5 12l5 5L20 7", strokeLinecap: "round", strokeLinejoin: "round" }) }),
  Shield: () => /* @__PURE__ */ i("svg", { width: "28", height: "28", viewBox: "0 0 32 32", fill: "none", children: [
    /* @__PURE__ */ e("path", { d: "M16 3L4 8v7c0 7.5 5.1 14.5 12 16 6.9-1.5 12-8.5 12-16V8L16 3z", fill: "currentColor", fillOpacity: "0.2", stroke: "currentColor", strokeWidth: "1.5" }),
    /* @__PURE__ */ e("path", { d: "M11 16l3 3 7-7", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" })
  ] }),
  Wallet: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "2", y: "6", width: "20", height: "14", rx: "2" }),
    /* @__PURE__ */ e("path", { d: "M2 10h20" }),
    /* @__PURE__ */ e("circle", { cx: "16", cy: "14", r: "1.5", fill: "currentColor" })
  ] }),
  User: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "8", r: "4" }),
    /* @__PURE__ */ e("path", { d: "M4 20c0-4 4-6 8-6s8 2 8 6", strokeLinecap: "round" })
  ] }),
  Key: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "8", cy: "15", r: "4" }),
    /* @__PURE__ */ e("path", { d: "M11.5 11.5L17 6m0 0l3 3m-3-3v3h3", strokeLinecap: "round", strokeLinejoin: "round" })
  ] }),
  Clock: () => /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "12", r: "9" }),
    /* @__PURE__ */ e("path", { d: "M12 7v5l3 3", strokeLinecap: "round", strokeLinejoin: "round" })
  ] }),
  Globe: () => /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "12", r: "9" }),
    /* @__PURE__ */ e("path", { d: "M12 3c-4 4-4 14 0 18m0-18c4 4 4 14 0 18M3 12h18" })
  ] }),
  Copy: () => /* @__PURE__ */ i("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "8", y: "8", width: "12", height: "12", rx: "2" }),
    /* @__PURE__ */ e("path", { d: "M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" })
  ] }),
  ExternalLink: () => /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3", strokeLinecap: "round", strokeLinejoin: "round" }) }),
  ArrowRight: () => /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M4 10h12m-4-4l4 4-4 4", strokeLinecap: "round", strokeLinejoin: "round" }) }),
  AlertCircle: () => /* @__PURE__ */ i("svg", { width: "18", height: "18", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "10", cy: "10", r: "8" }),
    /* @__PURE__ */ e("path", { d: "M10 6v4m0 3v1", strokeLinecap: "round" })
  ] }),
  Verified: () => /* @__PURE__ */ i("svg", { width: "48", height: "48", viewBox: "0 0 48 48", fill: "none", children: [
    /* @__PURE__ */ e("circle", { cx: "24", cy: "24", r: "20", fill: "currentColor", fillOpacity: "0.15" }),
    /* @__PURE__ */ e("path", { d: "M15 24l6 6 12-12", stroke: "currentColor", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round" })
  ] }),
  Building: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "4", y: "3", width: "16", height: "18", rx: "1" }),
    /* @__PURE__ */ e("path", { d: "M9 7h2m4 0h-2m-2 4h2m4 0h-2m-2 4h2m4 0h-2M9 21v-4h6v4" })
  ] }),
  Mail: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "2", y: "4", width: "20", height: "16", rx: "2" }),
    /* @__PURE__ */ e("path", { d: "M22 6l-10 7L2 6" })
  ] }),
  IdCard: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "2", y: "5", width: "20", height: "14", rx: "2" }),
    /* @__PURE__ */ e("circle", { cx: "8", cy: "12", r: "2" }),
    /* @__PURE__ */ e("path", { d: "M14 10h4m-4 4h4", strokeLinecap: "round" })
  ] }),
  Face: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "12", r: "10" }),
    /* @__PURE__ */ e("path", { d: "M8 14s1.5 2 4 2 4-2 4-2", strokeLinecap: "round" }),
    /* @__PURE__ */ e("circle", { cx: "9", cy: "9", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ e("circle", { cx: "15", cy: "9", r: "1", fill: "currentColor" })
  ] }),
  Upload: () => /* @__PURE__ */ e("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12", strokeLinecap: "round", strokeLinejoin: "round" }) }),
  FileText: () => /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("path", { d: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" }),
    /* @__PURE__ */ e("path", { d: "M14 2v6h6M16 13H8m8 4H8m2-8H8", strokeLinecap: "round" })
  ] })
}, be = [
  {
    type: f.KycBasic,
    label: "KYC Basic",
    description: "Email verification for basic identity confirmation",
    icon: m.Mail,
    requiredMethods: ["email"],
    optionalMethods: [],
    estimatedTime: "~2 min"
  },
  {
    type: f.KycFull,
    label: "KYC Full",
    description: "Complete identity verification with document and facial recognition",
    icon: m.IdCard,
    requiredMethods: ["email", "document", "facial"],
    optionalMethods: [],
    estimatedTime: "~5 min"
  },
  {
    type: f.BrazilianCpf,
    label: "CPF (Brazil)",
    description: "Brazilian individual taxpayer identification",
    icon: m.User,
    requiredMethods: ["cpf"],
    optionalMethods: ["document", "facial"],
    estimatedTime: "~3 min"
  },
  {
    type: f.BrazilianCnpj,
    label: "CNPJ (Brazil)",
    description: "Brazilian company taxpayer identification",
    icon: m.Building,
    requiredMethods: ["cnpj"],
    optionalMethods: ["document"],
    estimatedTime: "~3 min"
  },
  {
    type: f.AccreditedInvestor,
    label: "Accredited Investor",
    description: "SEC-compliant accredited investor verification",
    icon: m.Key,
    requiredMethods: ["email", "document"],
    optionalMethods: ["facial"],
    estimatedTime: "~10 min"
  },
  {
    type: f.QualifiedPurchaser,
    label: "Qualified Purchaser",
    description: "Institutional qualified purchaser verification",
    icon: m.Building,
    requiredMethods: ["email", "document"],
    optionalMethods: [],
    estimatedTime: "~15 min"
  }
], Ii = {
  email: {
    label: "Email Verification",
    icon: m.Mail,
    description: "Verify your email address with a confirmation code"
  },
  cpf: {
    label: "CPF Validation",
    icon: m.User,
    description: "Enter your Brazilian CPF number for validation"
  },
  cnpj: {
    label: "CNPJ Validation",
    icon: m.Building,
    description: "Enter your Brazilian CNPJ number for validation"
  },
  document: {
    label: "Document Upload",
    icon: m.FileText,
    description: "Upload a government-issued ID document"
  },
  facial: {
    label: "Facial Recognition",
    icon: m.Face,
    description: "3D facial biometric verification for enhanced security"
  }
}, Qe = [
  { id: "connect", title: "Connect", icon: m.Wallet },
  { id: "identity", title: "Verify", icon: m.User },
  { id: "issuing", title: "Issue", icon: m.Shield }
];
function Di({ selectedType: t, onSelect: r, allowedTypes: a }) {
  const n = a ? be.filter((c) => a.includes(c.type)) : be;
  return /* @__PURE__ */ i("div", { className: "cid-type-selector", children: [
    /* @__PURE__ */ i("div", { className: "cid-form-header", children: [
      /* @__PURE__ */ e("h3", { children: "Select Credential Type" }),
      /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "Choose the type of verification you need" })
    ] }),
    /* @__PURE__ */ e("div", { className: "cid-type-grid", children: n.map((c) => {
      const s = c.icon, y = t === c.type;
      return /* @__PURE__ */ i(
        "button",
        {
          className: L("cid-type-card", { "cid-type-card--selected": y }),
          onClick: () => r(c.type),
          children: [
            /* @__PURE__ */ e("div", { className: "cid-type-card-icon", children: /* @__PURE__ */ e(s, {}) }),
            /* @__PURE__ */ i("div", { className: "cid-type-card-content", children: [
              /* @__PURE__ */ e("span", { className: "cid-type-card-label", children: c.label }),
              /* @__PURE__ */ e("span", { className: "cid-type-card-desc", children: c.description })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-type-card-meta", children: [
              /* @__PURE__ */ i("span", { className: "cid-type-card-time", children: [
                /* @__PURE__ */ e(m.Clock, {}),
                c.estimatedTime
              ] }),
              y && /* @__PURE__ */ e("span", { className: "cid-type-card-check", children: /* @__PURE__ */ e(m.Check, {}) })
            ] })
          ]
        },
        c.type
      );
    }) })
  ] });
}
function Vi({
  email: t,
  onEmailChange: r,
  onSubmit: a,
  isSubmitting: n,
  error: c,
  codeSent: s,
  verificationCode: y,
  onCodeChange: v,
  onVerifyCode: _,
  onResendCode: o
}) {
  return s ? /* @__PURE__ */ i("div", { className: "cid-verification-step", children: [
    /* @__PURE__ */ i("div", { className: "cid-step-header", children: [
      /* @__PURE__ */ e("div", { className: "cid-step-icon cid-step-icon--success", children: /* @__PURE__ */ e(m.Check, {}) }),
      /* @__PURE__ */ i("div", { children: [
        /* @__PURE__ */ e("h4", { children: "Enter Verification Code" }),
        /* @__PURE__ */ i("p", { className: "cid-text-muted", children: [
          "Code sent to ",
          /* @__PURE__ */ e("strong", { children: t })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ i("form", { onSubmit: (w) => {
      w.preventDefault(), _();
    }, className: "cid-form", children: [
      /* @__PURE__ */ i("div", { className: "cid-input-group", children: [
        /* @__PURE__ */ e("label", { htmlFor: "cid-code", children: "6-Digit Code" }),
        /* @__PURE__ */ e(
          "input",
          {
            id: "cid-code",
            type: "text",
            value: y,
            onChange: (w) => v(w.target.value.replace(/\D/g, "").slice(0, 6)),
            placeholder: "000000",
            maxLength: 6,
            className: "cid-input--code",
            autoComplete: "one-time-code"
          }
        )
      ] }),
      c && /* @__PURE__ */ e("div", { className: "cid-error-text", children: c }),
      /* @__PURE__ */ e(
        "button",
        {
          type: "submit",
          className: "cid-btn cid-btn--primary cid-btn--full",
          disabled: n || y.length !== 6,
          children: n ? /* @__PURE__ */ i($, { children: [
            /* @__PURE__ */ e("span", { className: "cid-btn-spinner" }),
            " Verifying..."
          ] }) : /* @__PURE__ */ i($, { children: [
            "Verify Code ",
            /* @__PURE__ */ e(m.ArrowRight, {})
          ] })
        }
      ),
      /* @__PURE__ */ e("button", { type: "button", className: "cid-btn cid-btn--ghost cid-btn--full", onClick: o, children: "Resend Code" })
    ] })
  ] }) : /* @__PURE__ */ i("div", { className: "cid-verification-step", children: [
    /* @__PURE__ */ i("div", { className: "cid-step-header", children: [
      /* @__PURE__ */ e("div", { className: "cid-step-icon", children: /* @__PURE__ */ e(m.Mail, {}) }),
      /* @__PURE__ */ i("div", { children: [
        /* @__PURE__ */ e("h4", { children: "Email Verification" }),
        /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "We'll send a verification code to your email" })
      ] })
    ] }),
    /* @__PURE__ */ i("form", { onSubmit: (w) => {
      w.preventDefault(), a();
    }, className: "cid-form", children: [
      /* @__PURE__ */ i("div", { className: "cid-input-group", children: [
        /* @__PURE__ */ e("label", { htmlFor: "cid-email", children: "Email Address" }),
        /* @__PURE__ */ e(
          "input",
          {
            id: "cid-email",
            type: "email",
            value: t,
            onChange: (w) => r(w.target.value),
            placeholder: "you@example.com",
            required: !0,
            autoComplete: "email"
          }
        )
      ] }),
      c && /* @__PURE__ */ e("div", { className: "cid-error-text", children: c }),
      /* @__PURE__ */ e(
        "button",
        {
          type: "submit",
          className: "cid-btn cid-btn--primary cid-btn--full",
          disabled: n || !t.trim(),
          children: n ? /* @__PURE__ */ i($, { children: [
            /* @__PURE__ */ e("span", { className: "cid-btn-spinner" }),
            " Sending..."
          ] }) : /* @__PURE__ */ i($, { children: [
            "Send Code ",
            /* @__PURE__ */ e(m.ArrowRight, {})
          ] })
        }
      )
    ] })
  ] });
}
function Ge({ type: t, value: r, onChange: a, onSubmit: n, isSubmitting: c, error: s }) {
  const y = t === "cpf", v = y ? "CPF" : "CNPJ", _ = y ? "000.000.000-00" : "00.000.000/0000-00", o = y ? 14 : 18, w = (b) => {
    const k = b.replace(/\D/g, "");
    return y ? k.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2") : k.replace(/(\d{2})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1/$2").replace(/(\d{4})(\d{1,2})$/, "$1-$2");
  };
  return /* @__PURE__ */ i("div", { className: "cid-verification-step", children: [
    /* @__PURE__ */ i("div", { className: "cid-step-header", children: [
      /* @__PURE__ */ e("div", { className: "cid-step-icon", children: y ? /* @__PURE__ */ e(m.User, {}) : /* @__PURE__ */ e(m.Building, {}) }),
      /* @__PURE__ */ i("div", { children: [
        /* @__PURE__ */ i("h4", { children: [
          v,
          " Verification"
        ] }),
        /* @__PURE__ */ i("p", { className: "cid-text-muted", children: [
          "Enter your Brazilian ",
          v,
          " number"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ i("form", { onSubmit: (b) => {
      b.preventDefault(), n();
    }, className: "cid-form", children: [
      /* @__PURE__ */ i("div", { className: "cid-input-group", children: [
        /* @__PURE__ */ i("label", { htmlFor: `cid-${t}`, children: [
          v,
          " Number"
        ] }),
        /* @__PURE__ */ e(
          "input",
          {
            id: `cid-${t}`,
            type: "text",
            value: w(r),
            onChange: (b) => a(b.target.value.replace(/\D/g, "")),
            placeholder: _,
            maxLength: o
          }
        )
      ] }),
      s && /* @__PURE__ */ e("div", { className: "cid-error-text", children: s }),
      /* @__PURE__ */ e(
        "button",
        {
          type: "submit",
          className: "cid-btn cid-btn--primary cid-btn--full",
          disabled: c || r.length < (y ? 11 : 14),
          children: c ? /* @__PURE__ */ i($, { children: [
            /* @__PURE__ */ e("span", { className: "cid-btn-spinner" }),
            " Validating..."
          ] }) : /* @__PURE__ */ i($, { children: [
            "Validate ",
            v,
            " ",
            /* @__PURE__ */ e(m.ArrowRight, {})
          ] })
        }
      )
    ] })
  ] });
}
function Ti({ onFileSelect: t, selectedFile: r, onSubmit: a, isSubmitting: n, error: c }) {
  const s = (y) => {
    var _;
    const v = (_ = y.target.files) == null ? void 0 : _[0];
    v && t(v);
  };
  return /* @__PURE__ */ i("div", { className: "cid-verification-step", children: [
    /* @__PURE__ */ i("div", { className: "cid-step-header", children: [
      /* @__PURE__ */ e("div", { className: "cid-step-icon", children: /* @__PURE__ */ e(m.FileText, {}) }),
      /* @__PURE__ */ i("div", { children: [
        /* @__PURE__ */ e("h4", { children: "Document Upload" }),
        /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "Upload a government-issued ID document" })
      ] })
    ] }),
    /* @__PURE__ */ i("div", { className: "cid-form", children: [
      /* @__PURE__ */ i("div", { className: "cid-upload-area", children: [
        /* @__PURE__ */ e(
          "input",
          {
            type: "file",
            id: "cid-document",
            accept: "image/*,.pdf",
            onChange: s,
            className: "cid-upload-input"
          }
        ),
        /* @__PURE__ */ e("label", { htmlFor: "cid-document", className: "cid-upload-label", children: r ? /* @__PURE__ */ i($, { children: [
          /* @__PURE__ */ e(m.FileText, {}),
          /* @__PURE__ */ e("span", { className: "cid-upload-filename", children: r.name }),
          /* @__PURE__ */ i("span", { className: "cid-upload-size", children: [
            (r.size / 1024).toFixed(1),
            " KB"
          ] })
        ] }) : /* @__PURE__ */ i($, { children: [
          /* @__PURE__ */ e(m.Upload, {}),
          /* @__PURE__ */ e("span", { children: "Click to upload or drag and drop" }),
          /* @__PURE__ */ e("span", { className: "cid-upload-hint", children: "PDF, JPG, PNG up to 10MB" })
        ] }) })
      ] }),
      /* @__PURE__ */ i("div", { className: "cid-document-types", children: [
        /* @__PURE__ */ i("span", { className: "cid-document-type", children: [
          /* @__PURE__ */ e(m.IdCard, {}),
          " ID Card"
        ] }),
        /* @__PURE__ */ i("span", { className: "cid-document-type", children: [
          /* @__PURE__ */ e(m.FileText, {}),
          " Passport"
        ] }),
        /* @__PURE__ */ i("span", { className: "cid-document-type", children: [
          /* @__PURE__ */ e(m.FileText, {}),
          " Driver's License"
        ] })
      ] }),
      c && /* @__PURE__ */ e("div", { className: "cid-error-text", children: c }),
      /* @__PURE__ */ e(
        "button",
        {
          type: "button",
          className: "cid-btn cid-btn--primary cid-btn--full",
          disabled: n || !r,
          onClick: a,
          children: n ? /* @__PURE__ */ i($, { children: [
            /* @__PURE__ */ e("span", { className: "cid-btn-spinner" }),
            " Uploading..."
          ] }) : /* @__PURE__ */ i($, { children: [
            "Upload Document ",
            /* @__PURE__ */ e(m.ArrowRight, {})
          ] })
        }
      )
    ] })
  ] });
}
function Pi({ onCapture: t, onError: r, onStatusChange: a, isCompleted: n, error: c }) {
  return /* @__PURE__ */ i("div", { className: "cid-verification-step", children: [
    /* @__PURE__ */ i("div", { className: "cid-step-header", children: [
      /* @__PURE__ */ e("div", { className: "cid-step-icon", children: /* @__PURE__ */ e(m.Face, {}) }),
      /* @__PURE__ */ i("div", { children: [
        /* @__PURE__ */ e("h4", { children: "Facial Verification" }),
        /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "Capture your face for identity verification" })
      ] })
    ] }),
    /* @__PURE__ */ i("div", { className: "cid-form", children: [
      n ? /* @__PURE__ */ i("div", { className: "cid-facial-completed-state", children: [
        /* @__PURE__ */ e("div", { className: "cid-facial-success-icon", children: /* @__PURE__ */ e(m.Check, {}) }),
        /* @__PURE__ */ e("p", { children: "Facial verification completed successfully" }),
        /* @__PURE__ */ i("div", { className: "cid-success-badge", children: [
          /* @__PURE__ */ e(m.Check, {}),
          " Verification Successful"
        ] })
      ] }) : /* @__PURE__ */ e(
        Ei,
        {
          onCapture: t,
          onError: r,
          onStatusChange: a,
          autoStart: !0,
          captureDelay: 3e3,
          showGuide: !0
        }
      ),
      c && /* @__PURE__ */ e("div", { className: "cid-error-text", children: c })
    ] })
  ] });
}
function Li({ methods: t, completedMethods: r, currentMethod: a }) {
  return /* @__PURE__ */ e("div", { className: "cid-verification-progress", children: t.map((n, c) => {
    const s = Ii[n], y = r.includes(n), v = a === n, _ = s.icon;
    return /* @__PURE__ */ i(
      "div",
      {
        className: L("cid-progress-item", {
          "cid-progress-item--completed": y,
          "cid-progress-item--current": v
        }),
        children: [
          /* @__PURE__ */ e("div", { className: "cid-progress-icon", children: y ? /* @__PURE__ */ e(m.Check, {}) : /* @__PURE__ */ e(_, {}) }),
          /* @__PURE__ */ e("span", { className: "cid-progress-label", children: s.label }),
          c < t.length - 1 && /* @__PURE__ */ e("div", { className: "cid-progress-line" })
        ]
      },
      n
    );
  }) });
}
function pt() {
  var je, Ke, $e;
  const {
    state: t,
    config: r,
    wallet: a,
    closeModal: n,
    isModalOpen: c,
    startKYCSession: s,
    submitVerificationCode: y,
    setStep: v,
    getCredentialDID: _,
    fetchCredential: o,
    fetchCredentialWithVC: w
  } = le(), b = a == null ? void 0 : a.publicKey, k = (a == null ? void 0 : a.connected) ?? !1, N = (a == null ? void 0 : a.connecting) ?? !1, E = a == null ? void 0 : a.wallet, [B, P] = A("view"), [x, d] = A(
    r.requiredCredentialType || null
  ), [h, S] = A(null), [U, R] = A([]), [l, T] = A(""), [j, H] = A(!1), [I, u] = A(""), [p, g] = A(""), [F, K] = A(""), [W, O] = A(null), [ii, me] = A("idle"), [Gi, Ie] = A(null), [_e, De] = A(null), [oe, G] = A(!1), [he, J] = A(null), [Ve, Te] = A(!1), [ne, Pe] = A(null), [ue, ge] = A("overview"), ce = x ? be.find((M) => M.type === x) : null, se = (ce == null ? void 0 : ce.requiredMethods) || [], ti = r.theme === "auto" ? typeof window < "u" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : r.theme || "dark";
  if (ie(() => {
    c ? requestAnimationFrame(() => Te(!0)) : Te(!1);
  }, [c]), ie(() => {
    c && (T(""), H(!1), u(""), g(""), K(""), O(null), me("idle"), Ie(null), De(null), J(null), R([]), S(null), ge("overview"), b && !t.credential && !t.loading && o());
  }, [c, b]), ie(() => {
    c && (t.credential ? P("view") : t.loading || P("create"));
  }, [c, t.credential, t.loading]), ie(() => {
    x && se.length > 0 && !h && S(se[0]);
  }, [x, se, h]), !c) return null;
  const ri = (M) => {
    M.target === M.currentTarget && n();
  }, de = async (M, D) => {
    await navigator.clipboard.writeText(M), Pe(D), setTimeout(() => Pe(null), 2e3);
  }, pe = (M, D = 6) => `${M.slice(0, D)}...${M.slice(-D)}`, ai = () => t.currentStep === "success" ? 3 : t.currentStep === "issuing" || t.currentStep === "processing" ? 2 : t.currentStep === "identity" ? 1 : 0, Le = fe(() => {
  });
  Le.current = () => {
    if (!h) return;
    R((D) => [...D, h]);
    const M = se.indexOf(h);
    M < se.length - 1 ? S(se[M + 1]) : (S(null), Re());
  };
  const ye = V(() => {
    Le.current();
  }, []), ni = async () => {
    G(!0), J(null);
    try {
      await s(l), H(!0);
    } catch (M) {
      J(M instanceof Error ? M.message : "Failed to send verification code");
    } finally {
      G(!1);
    }
  }, ci = async () => {
    G(!0), J(null);
    try {
      await y(I), ye();
    } catch (M) {
      J(M instanceof Error ? M.message : "Invalid verification code");
    } finally {
      G(!1);
    }
  }, We = async () => {
    G(!0), J(null);
    try {
      await new Promise((M) => setTimeout(M, 1500)), ye();
    } catch (M) {
      J(M instanceof Error ? M.message : "Validation failed");
    } finally {
      G(!1);
    }
  }, si = async () => {
    G(!0), J(null);
    try {
      await new Promise((M) => setTimeout(M, 2e3)), ye();
    } catch (M) {
      J(M instanceof Error ? M.message : "Upload failed");
    } finally {
      G(!1);
    }
  }, di = V(async (M) => {
    var D, Q;
    Ie(M), J(null);
    try {
      if (_e && r.apiEndpoint) {
        const q = await fetch(`${r.apiEndpoint}/api/kyc/session/${_e}/facial`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageData: M.imageData,
            timestamp: M.timestamp,
            deviceInfo: M.deviceInfo
          })
        });
        if (!q.ok) {
          const z = await q.json();
          throw new Error(z.error || "Facial verification failed");
        }
        const Z = await q.json();
        if (!((D = Z.facialVerification) != null && D.valid))
          throw new Error(((Q = Z.facialVerification) == null ? void 0 : Q.message) || "Facial verification failed");
      }
      me("completed"), ye();
    } catch (q) {
      J(q instanceof Error ? q.message : "Facial verification failed"), me("error");
    }
  }, [_e, r.apiEndpoint, ye]), li = V((M) => {
    J(M), me("error");
  }, []), oi = V((M) => {
    me(M);
  }, []), Re = async () => {
    var M, D, Q, q, Z, z;
    if (!b || !x) {
      J("Wallet not connected or credential type not selected");
      return;
    }
    G(!0), J(null);
    try {
      if (!r.apiEndpoint)
        throw new Error("API endpoint not configured");
      const Ue = {
        [f.KycBasic]: "kycBasic",
        [f.KycFull]: "kycFull",
        [f.AccreditedInvestor]: "accreditedInvestor",
        [f.QualifiedPurchaser]: "qualifiedPurchaser",
        [f.BrazilianCpf]: "brazilianCpf",
        [f.BrazilianCnpj]: "brazilianCnpj"
      }[x], Ce = await fetch(`${r.apiEndpoint}/api/kyc/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletAddress: b.toBase58(),
          credentialType: Ue
        })
      });
      if (!Ce.ok) {
        const ke = await Ce.json();
        throw new Error(ke.error || "Failed to create KYC session");
      }
      const we = (await Ce.json()).sessionId;
      De(we);
      const te = {
        fullName: l ? l.split("@")[0] : "User"
        // Fallback name
      };
      p && (te.cpf = p.replace(/\D/g, ""), te.fullName = te.fullName || "CPF User"), F && (te.cnpj = F.replace(/\D/g, "")), l && (te.email = l), Ue === "kycBasic" && (te.dateOfBirth = "1990-01-01", te.country = "BR");
      const Oe = await fetch(`${r.apiEndpoint}/api/kyc/session/${we}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(te)
      });
      if (!Oe.ok) {
        const ke = await Oe.json();
        throw new Error(ke.error || "Failed to update KYC session");
      }
      const ze = await fetch(`${r.apiEndpoint}/api/kyc/session/${we}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      }), re = await ze.json();
      if (!ze.ok || !((M = re.verificationResult) != null && M.passed))
        throw new Error(re.error || ((D = re.verificationResult) == null ? void 0 : D.reason) || "Verification failed");
      console.log("Credential issued:", re);
      const ui = {
        verifiableCredential: (Q = re.verificationResult) == null ? void 0 : Q.verifiableCredential,
        didDocument: (q = re.verificationResult) == null ? void 0 : q.didDocument,
        credentialPDA: (Z = re.verificationResult) == null ? void 0 : Z.credentialPDA,
        signature: (z = re.verificationResult) == null ? void 0 : z.credentialSignature
      };
      await w(ui), v("success");
    } catch (ee) {
      console.error("Issue credential error:", ee), J(ee instanceof Error ? ee.message : "Failed to issue credential on-chain");
    } finally {
      G(!1);
    }
  }, Fe = he || t.error, Ne = _(), hi = () => {
    if (t.loading)
      return /* @__PURE__ */ i("div", { className: "cid-content-center cid-fade-in", children: [
        /* @__PURE__ */ i("div", { className: "cid-spinner-container", children: [
          /* @__PURE__ */ e("div", { className: "cid-spinner" }),
          /* @__PURE__ */ e("div", { className: "cid-spinner-glow" })
        ] }),
        /* @__PURE__ */ i("h3", { children: [
          t.currentStep === "checking" && "Checking credentials...",
          t.currentStep === "issuing" && "Issuing credential on-chain...",
          t.currentStep === "processing" && "Processing verification...",
          !["checking", "issuing", "processing"].includes(t.currentStep) && "Loading..."
        ] }),
        /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "This may take a few seconds" })
      ] });
    if (t.isVerified && t.credential || B === "view" && t.credential) {
      const M = be.find((z) => {
        var ee;
        return z.type === ((ee = t.credential) == null ? void 0 : ee.credentialType);
      }), D = t.credential, Q = (z) => new Date(z * 1e3).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
      }), Z = (() => {
        const z = D.status;
        return z === C.Active ? { label: "Active", className: "cid-badge--success" } : z === C.Expired ? { label: "Expired", className: "cid-badge--warning" } : z === C.Revoked ? { label: "Revoked", className: "cid-badge--error" } : z === C.Suspended ? { label: "Suspended", className: "cid-badge--warning" } : { label: "Unknown", className: "" };
      })();
      return /* @__PURE__ */ i("div", { className: "cid-view-credential cid-fade-in", children: [
        /* @__PURE__ */ i("div", { className: "cid-view-header", children: [
          /* @__PURE__ */ e("div", { className: "cid-view-icon", children: /* @__PURE__ */ e(m.Verified, {}) }),
          /* @__PURE__ */ i("div", { className: "cid-view-title", children: [
            /* @__PURE__ */ e("h3", { children: (M == null ? void 0 : M.label) || "Credential" }),
            /* @__PURE__ */ i("span", { className: L("cid-badge", Z.className), children: [
              /* @__PURE__ */ e("span", { className: "cid-status-dot cid-status-dot--active" }),
              Z.label
            ] })
          ] })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-view-tabs", children: [
          /* @__PURE__ */ e(
            "button",
            {
              className: L("cid-view-tab", ue === "overview" && "cid-view-tab--active"),
              onClick: () => ge("overview"),
              children: "Overview"
            }
          ),
          /* @__PURE__ */ e(
            "button",
            {
              className: L("cid-view-tab", ue === "onchain" && "cid-view-tab--active"),
              onClick: () => ge("onchain"),
              children: "On-Chain"
            }
          ),
          /* @__PURE__ */ e(
            "button",
            {
              className: L("cid-view-tab", ue === "vc" && "cid-view-tab--active"),
              onClick: () => ge("vc"),
              children: "W3C VC"
            }
          )
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-view-content", children: [
          ue === "overview" && /* @__PURE__ */ i("div", { className: "cid-view-overview", children: [
            /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "DID" }),
              /* @__PURE__ */ i(
                "button",
                {
                  className: "cid-credential-value cid-credential-value--copy",
                  onClick: () => de(D.did, "credential-did"),
                  children: [
                    pe(D.did, 12),
                    ne === "credential-did" ? /* @__PURE__ */ e(m.Check, {}) : /* @__PURE__ */ e(m.Copy, {})
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "Issued" }),
              /* @__PURE__ */ i("span", { className: "cid-credential-value", children: [
                /* @__PURE__ */ e(m.Clock, {}),
                Q(D.issuedAt.toNumber())
              ] })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "Expires" }),
              /* @__PURE__ */ i("span", { className: "cid-credential-value", children: [
                /* @__PURE__ */ e(m.Clock, {}),
                Q(D.expiresAt.toNumber())
              ] })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "Version" }),
              /* @__PURE__ */ i("span", { className: "cid-credential-value", children: [
                "v",
                D.version
              ] })
            ] })
          ] }),
          ue === "onchain" && /* @__PURE__ */ i("div", { className: "cid-view-onchain", children: [
            /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "Holder" }),
              /* @__PURE__ */ i(
                "button",
                {
                  className: "cid-credential-value cid-credential-value--copy",
                  onClick: () => de(D.holder.toBase58(), "holder"),
                  children: [
                    pe(D.holder.toBase58(), 8),
                    ne === "holder" ? /* @__PURE__ */ e(m.Check, {}) : /* @__PURE__ */ e(m.Copy, {})
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "Issuer" }),
              /* @__PURE__ */ i(
                "button",
                {
                  className: "cid-credential-value cid-credential-value--copy",
                  onClick: () => de(D.issuer.toBase58(), "issuer"),
                  children: [
                    pe(D.issuer.toBase58(), 8),
                    ne === "issuer" ? /* @__PURE__ */ e(m.Check, {}) : /* @__PURE__ */ e(m.Copy, {})
                  ]
                }
              )
            ] }),
            D.credentialPDA && /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "PDA" }),
              /* @__PURE__ */ i(
                "button",
                {
                  className: "cid-credential-value cid-credential-value--copy",
                  onClick: () => de(D.credentialPDA || "", "pda"),
                  children: [
                    pe(D.credentialPDA, 8),
                    ne === "pda" ? /* @__PURE__ */ e(m.Check, {}) : /* @__PURE__ */ e(m.Copy, {})
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-view-timestamps", children: [
              /* @__PURE__ */ i("div", { className: "cid-timestamp-item", children: [
                /* @__PURE__ */ e("span", { children: "Issued At" }),
                /* @__PURE__ */ e("code", { children: D.issuedAt.toNumber() })
              ] }),
              /* @__PURE__ */ i("div", { className: "cid-timestamp-item", children: [
                /* @__PURE__ */ e("span", { children: "Expires At" }),
                /* @__PURE__ */ e("code", { children: D.expiresAt.toNumber() })
              ] })
            ] })
          ] }),
          ue === "vc" && /* @__PURE__ */ e("div", { className: "cid-view-vc", children: D.verifiableCredential ? /* @__PURE__ */ i($, { children: [
            /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "Types" }),
              /* @__PURE__ */ e("div", { className: "cid-vc-types", children: D.verifiableCredential.type.map((z, ee) => /* @__PURE__ */ e("span", { className: "cid-vc-type-tag", children: z }, ee)) })
            ] }),
            D.verifiableCredential.proof && /* @__PURE__ */ i("div", { className: "cid-credential-row", children: [
              /* @__PURE__ */ e("span", { className: "cid-credential-label", children: "Proof Type" }),
              /* @__PURE__ */ e("span", { className: "cid-credential-value cid-credential-value--proof", children: D.verifiableCredential.proof.type })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-vc-json-box", children: [
              /* @__PURE__ */ i("div", { className: "cid-vc-json-header", children: [
                /* @__PURE__ */ e("span", { children: "Full JSON" }),
                /* @__PURE__ */ e(
                  "button",
                  {
                    className: "cid-vc-copy-btn",
                    onClick: () => de(JSON.stringify(D.verifiableCredential, null, 2), "vc-json"),
                    children: ne === "vc-json" ? "Copied!" : "Copy"
                  }
                )
              ] }),
              /* @__PURE__ */ e("pre", { children: JSON.stringify(D.verifiableCredential, null, 2) })
            ] })
          ] }) : /* @__PURE__ */ i("div", { className: "cid-vc-empty", children: [
            /* @__PURE__ */ e(m.FileText, {}),
            /* @__PURE__ */ e("p", { children: "W3C VC data not available" })
          ] }) })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-view-actions", children: [
          /* @__PURE__ */ i("button", { className: "cid-btn cid-btn--ghost", onClick: () => P("create"), children: [
            /* @__PURE__ */ e(m.ArrowRight, {}),
            "Add New Credential"
          ] }),
          /* @__PURE__ */ i("button", { className: "cid-btn cid-btn--primary", onClick: n, children: [
            "Continue",
            /* @__PURE__ */ e(m.ArrowRight, {})
          ] })
        ] })
      ] });
    }
    return !k && !N && !b ? /* @__PURE__ */ i("div", { className: "cid-content-center cid-fade-in", children: [
      /* @__PURE__ */ e("div", { className: "cid-icon-large cid-icon-large--dashed", children: /* @__PURE__ */ e(m.Wallet, {}) }),
      /* @__PURE__ */ e("h3", { children: "Connect Your Wallet" }),
      /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "Connect your Solana wallet to verify your identity and receive an on-chain credential." }),
      /* @__PURE__ */ i("div", { className: "cid-hint-box", children: [
        /* @__PURE__ */ e(m.AlertCircle, {}),
        /* @__PURE__ */ e("span", { children: "Use the wallet button in the application header to connect" })
      ] })
    ] }) : N || k && !b ? /* @__PURE__ */ i("div", { className: "cid-content-center cid-fade-in", children: [
      /* @__PURE__ */ i("div", { className: "cid-spinner-container", children: [
        /* @__PURE__ */ e("div", { className: "cid-spinner" }),
        /* @__PURE__ */ e("div", { className: "cid-spinner-glow" })
      ] }),
      /* @__PURE__ */ e("h3", { children: N ? "Connecting Wallet..." : "Loading Wallet..." }),
      /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "Please wait while we connect to your wallet" })
    ] }) : x ? h && b ? /* @__PURE__ */ i("div", { className: "cid-verification-flow", children: [
      /* @__PURE__ */ e(
        Li,
        {
          methods: se,
          completedMethods: U,
          currentMethod: h
        }
      ),
      h === "email" && /* @__PURE__ */ e(
        Vi,
        {
          email: l,
          onEmailChange: T,
          onSubmit: ni,
          isSubmitting: oe,
          error: he,
          codeSent: j,
          verificationCode: I,
          onCodeChange: u,
          onVerifyCode: ci,
          onResendCode: () => {
            H(!1), u("");
          }
        }
      ),
      h === "cpf" && /* @__PURE__ */ e(
        Ge,
        {
          type: "cpf",
          value: p,
          onChange: g,
          onSubmit: We,
          isSubmitting: oe,
          error: he
        }
      ),
      h === "cnpj" && /* @__PURE__ */ e(
        Ge,
        {
          type: "cnpj",
          value: F,
          onChange: K,
          onSubmit: We,
          isSubmitting: oe,
          error: he
        }
      ),
      h === "document" && /* @__PURE__ */ e(
        Ti,
        {
          selectedFile: W,
          onFileSelect: O,
          onSubmit: si,
          isSubmitting: oe,
          error: he
        }
      ),
      h === "facial" && /* @__PURE__ */ e(
        Pi,
        {
          onCapture: di,
          onError: li,
          onStatusChange: oi,
          isCompleted: ii === "completed",
          error: he
        }
      )
    ] }) : oe ? /* @__PURE__ */ i("div", { className: "cid-content-center cid-fade-in", children: [
      /* @__PURE__ */ i("div", { className: "cid-spinner-container", children: [
        /* @__PURE__ */ e("div", { className: "cid-spinner" }),
        /* @__PURE__ */ e("div", { className: "cid-spinner-glow" })
      ] }),
      /* @__PURE__ */ e("h3", { children: "Issuing Credential..." }),
      /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "Creating your on-chain verifiable credential" })
    ] }) : /* @__PURE__ */ i("div", { className: "cid-content-center cid-fade-in", children: [
      /* @__PURE__ */ e("div", { className: "cid-success-icon", children: /* @__PURE__ */ e(m.Check, {}) }),
      /* @__PURE__ */ e("h3", { children: "Verification Complete" }),
      /* @__PURE__ */ e("p", { className: "cid-text-muted", children: "All verification steps completed successfully" }),
      /* @__PURE__ */ i(
        "button",
        {
          className: "cid-btn cid-btn--primary cid-btn--full",
          onClick: Re,
          children: [
            "Issue Credential ",
            /* @__PURE__ */ e(m.ArrowRight, {})
          ]
        }
      )
    ] }) : /* @__PURE__ */ e(
      Di,
      {
        selectedType: x,
        onSelect: d
      }
    );
  };
  return /* @__PURE__ */ e(
    "div",
    {
      className: L("cid-backdrop", ti, { "cid-backdrop--visible": Ve }),
      onClick: ri,
      children: /* @__PURE__ */ i("div", { className: L("cid-modal cid-modal--wide", { "cid-modal--visible": Ve }), children: [
        /* @__PURE__ */ e("button", { className: "cid-close", onClick: n, "aria-label": "Close", children: /* @__PURE__ */ e(m.Close, {}) }),
        /* @__PURE__ */ i("div", { className: "cid-modal-layout", children: [
          /* @__PURE__ */ i("div", { className: "cid-panel cid-panel--info", children: [
            /* @__PURE__ */ e("div", { className: "cid-panel-header", children: /* @__PURE__ */ i("div", { className: "cid-brand", children: [
              /* @__PURE__ */ e("div", { className: "cid-brand-logo", children: /* @__PURE__ */ e(m.Shield, {}) }),
              /* @__PURE__ */ i("div", { children: [
                /* @__PURE__ */ e("h2", { children: ((je = r.branding) == null ? void 0 : je.companyName) || "Credential ID" }),
                /* @__PURE__ */ e("span", { className: "cid-brand-tagline", children: "Decentralized Identity" })
              ] })
            ] }) }),
            /* @__PURE__ */ i("div", { className: "cid-panel-body", children: [
              ce && /* @__PURE__ */ i("div", { className: "cid-info-card cid-info-card--selected", children: [
                /* @__PURE__ */ i("div", { className: "cid-info-card-header", children: [
                  /* @__PURE__ */ e(ce.icon, {}),
                  /* @__PURE__ */ e("span", { children: ce.label }),
                  /* @__PURE__ */ e(
                    "button",
                    {
                      className: "cid-change-btn",
                      onClick: () => {
                        d(null), S(null), R([]);
                      },
                      children: "Change"
                    }
                  )
                ] }),
                /* @__PURE__ */ e("p", { className: "cid-info-card-desc", children: ce.description })
              ] }),
              k && b && /* @__PURE__ */ i("div", { className: "cid-info-card cid-info-card--wallet", children: [
                /* @__PURE__ */ i("div", { className: "cid-info-card-header", children: [
                  /* @__PURE__ */ e(m.Wallet, {}),
                  /* @__PURE__ */ e("span", { children: "Connected Wallet" }),
                  /* @__PURE__ */ e("span", { className: "cid-status-dot cid-status-dot--active" })
                ] }),
                /* @__PURE__ */ i("div", { className: "cid-wallet-info", children: [
                  (E == null ? void 0 : E.adapter.icon) && /* @__PURE__ */ e("img", { src: E.adapter.icon, alt: E.adapter.name, className: "cid-wallet-icon" }),
                  /* @__PURE__ */ i("div", { className: "cid-wallet-details", children: [
                    /* @__PURE__ */ e("span", { className: "cid-wallet-name", children: (E == null ? void 0 : E.adapter.name) || "Wallet" }),
                    /* @__PURE__ */ i(
                      "button",
                      {
                        className: "cid-wallet-address",
                        onClick: () => de(b.toBase58(), "wallet"),
                        title: "Click to copy",
                        children: [
                          pe(b.toBase58()),
                          ne === "wallet" ? /* @__PURE__ */ e(m.Check, {}) : /* @__PURE__ */ e(m.Copy, {})
                        ]
                      }
                    )
                  ] })
                ] })
              ] }),
              Ne && /* @__PURE__ */ i("div", { className: "cid-info-card cid-info-card--did", children: [
                /* @__PURE__ */ i("div", { className: "cid-info-card-header", children: [
                  /* @__PURE__ */ e(m.Globe, {}),
                  /* @__PURE__ */ e("span", { children: "W3C DID" })
                ] }),
                /* @__PURE__ */ i(
                  "button",
                  {
                    className: "cid-did-value",
                    onClick: () => de(Ne, "did"),
                    title: "Click to copy",
                    children: [
                      pe(Ne, 12),
                      ne === "did" ? /* @__PURE__ */ e(m.Check, {}) : /* @__PURE__ */ e(m.Copy, {})
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ i("div", { className: "cid-info-card cid-info-card--network", children: [
                /* @__PURE__ */ i("div", { className: "cid-info-card-header", children: [
                  /* @__PURE__ */ e(m.Globe, {}),
                  /* @__PURE__ */ e("span", { children: "Network" })
                ] }),
                /* @__PURE__ */ e("span", { className: L("cid-network-badge", `cid-network-badge--${r.network}`), children: r.network })
              ] }),
              /* @__PURE__ */ e("div", { className: "cid-steps-vertical", children: Qe.map((M, D) => {
                const Q = ai(), q = D < Q, Z = D === Q && t.currentStep !== "success", z = M.icon;
                return /* @__PURE__ */ i(
                  "div",
                  {
                    className: L("cid-step-v", {
                      "cid-step-v--completed": q,
                      "cid-step-v--current": Z
                    }),
                    children: [
                      /* @__PURE__ */ e("div", { className: "cid-step-v-indicator", children: q ? /* @__PURE__ */ e(m.Check, {}) : /* @__PURE__ */ e(z, {}) }),
                      /* @__PURE__ */ e("span", { className: "cid-step-v-title", children: M.title }),
                      D < Qe.length - 1 && /* @__PURE__ */ e("div", { className: "cid-step-v-line" })
                    ]
                  },
                  M.id
                );
              }) })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-panel-footer", children: [
              /* @__PURE__ */ i("p", { children: [
                "Powered by ",
                /* @__PURE__ */ e("strong", { children: "Credential ID Protocol" })
              ] }),
              /* @__PURE__ */ i("div", { className: "cid-footer-links", children: [
                ((Ke = r.branding) == null ? void 0 : Ke.privacyPolicyUrl) && /* @__PURE__ */ i("a", { href: r.branding.privacyPolicyUrl, target: "_blank", rel: "noopener noreferrer", children: [
                  "Privacy ",
                  /* @__PURE__ */ e(m.ExternalLink, {})
                ] }),
                (($e = r.branding) == null ? void 0 : $e.termsUrl) && /* @__PURE__ */ i("a", { href: r.branding.termsUrl, target: "_blank", rel: "noopener noreferrer", children: [
                  "Terms ",
                  /* @__PURE__ */ e(m.ExternalLink, {})
                ] })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-panel cid-panel--content", children: [
            hi(),
            Fe && t.currentStep !== "error" && !oe && /* @__PURE__ */ i("div", { className: "cid-error-inline cid-fade-in", children: [
              /* @__PURE__ */ e(m.AlertCircle, {}),
              /* @__PURE__ */ e("span", { children: Fe })
            ] })
          ] })
        ] })
      ] })
    }
  );
}
function Wi({
  children: t,
  requiredType: r,
  fallback: a,
  showLoading: n = !0,
  loadingComponent: c
}) {
  const { state: s, hasValidCredential: y, openModal: v } = le();
  return s.loading && n ? c ? /* @__PURE__ */ e($, { children: c }) : /* @__PURE__ */ i("div", { className: "cid-gate-loading", children: [
    /* @__PURE__ */ e("div", { className: "cid-gate-spinner" }),
    /* @__PURE__ */ e("p", { children: "Checking credentials..." })
  ] }) : y(r) ? /* @__PURE__ */ e($, { children: t }) : a ? /* @__PURE__ */ e($, { children: a }) : /* @__PURE__ */ i("div", { className: "cid-gate cid-slide-up", children: [
    /* @__PURE__ */ e("div", { className: "cid-gate-icon", children: /* @__PURE__ */ i("svg", { width: "48", height: "48", viewBox: "0 0 48 48", fill: "none", children: [
      /* @__PURE__ */ e(
        "circle",
        {
          cx: "24",
          cy: "24",
          r: "20",
          stroke: "currentColor",
          strokeWidth: "2",
          strokeDasharray: "4 4"
        }
      ),
      /* @__PURE__ */ e(
        "path",
        {
          d: "M24 14v8M24 26v2",
          stroke: "currentColor",
          strokeWidth: "2",
          strokeLinecap: "round"
        }
      )
    ] }) }),
    /* @__PURE__ */ e("h3", { className: "cid-gate-title", children: "Verification Required" }),
    /* @__PURE__ */ e("p", { className: "cid-gate-description", children: "You need to verify your identity to access this content." }),
    /* @__PURE__ */ i(
      "button",
      {
        className: "cid-gate-btn",
        onClick: v,
        children: [
          /* @__PURE__ */ i("svg", { width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
            /* @__PURE__ */ e("path", { d: "M10 2L3 6v5c0 5 3 9.5 7 10.5 4-1 7-5.5 7-10.5V6l-7-4z" }),
            /* @__PURE__ */ e("path", { d: "M7 10l2 2 4-4", strokeLinecap: "round", strokeLinejoin: "round" })
          ] }),
          "Start Verification"
        ]
      }
    )
  ] });
}
function ft(t, r) {
  return function(n) {
    return /* @__PURE__ */ e(Wi, { requiredType: r == null ? void 0 : r.requiredType, fallback: r == null ? void 0 : r.fallback, children: /* @__PURE__ */ e(t, { ...n }) });
  };
}
function vt({
  variant: t = "primary",
  size: r = "md",
  className: a,
  showStatus: n = !0,
  label: c
}) {
  const { state: s, openModal: y } = le(), v = () => c || (s.loading ? "Checking..." : s.isVerified ? "Verified" : "Verify Identity"), _ = () => s.loading ? "var(--cid-text-muted)" : s.isVerified ? "var(--cid-success)" : "var(--cid-primary)";
  return /* @__PURE__ */ i(
    "button",
    {
      className: L(
        "cid-button",
        `cid-button--${t}`,
        `cid-button--${r}`,
        {
          "cid-button--verified": s.isVerified,
          "cid-button--loading": s.loading
        },
        a
      ),
      onClick: y,
      disabled: s.loading,
      children: [
        n && /* @__PURE__ */ e(
          "span",
          {
            className: "cid-button-status",
            style: { backgroundColor: _() }
          }
        ),
        /* @__PURE__ */ i(
          "svg",
          {
            width: "18",
            height: "18",
            viewBox: "0 0 18 18",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "2",
            children: [
              /* @__PURE__ */ e("path", { d: "M9 2L3 5v4c0 4.5 2.7 8.5 6 9.5 3.3-1 6-5 6-9.5V5L9 2z" }),
              s.isVerified && /* @__PURE__ */ e(
                "path",
                {
                  d: "M6 9l2 2 4-4",
                  strokeLinecap: "round",
                  strokeLinejoin: "round",
                  className: "cid-check-path"
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ e("span", { children: v() })
      ]
    }
  );
}
function mt({
  size: t = "md",
  showType: r = !1,
  showExpiry: a = !1,
  className: n,
  compact: c = !1
}) {
  const { state: s } = le(), y = () => s.loading ? "Checking..." : s.credential ? s.credential.status === C.Revoked ? "Revoked" : s.credential.status === C.Expired ? "Expired" : s.credential.status === C.Suspended ? "Suspended" : s.isVerified ? "Verified" : "Invalid" : "Not Verified", v = () => s.loading || !s.credential ? "neutral" : s.isVerified ? "success" : s.credential.status === C.Expired ? "warning" : "error", _ = (w) => ({
    [f.KycBasic]: "Basic KYC",
    [f.KycFull]: "Full KYC",
    [f.AccreditedInvestor]: "Accredited",
    [f.QualifiedPurchaser]: "Qualified",
    [f.BrazilianCpf]: "CPF",
    [f.BrazilianCnpj]: "CNPJ"
  })[w] || w, o = v();
  return c ? /* @__PURE__ */ i(
    "div",
    {
      className: L("cid-badge-compact", `cid-badge--${o}`, `cid-badge--${t}`, "cid-fade-in", n),
      children: [
        /* @__PURE__ */ e("span", { className: "cid-badge-dot" }),
        s.isVerified && /* @__PURE__ */ e("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M2.5 6l2.5 2.5 4.5-4.5", strokeLinecap: "round", strokeLinejoin: "round" }) })
      ]
    }
  ) : /* @__PURE__ */ i(
    "div",
    {
      className: L("cid-badge", `cid-badge--${o}`, `cid-badge--${t}`, "cid-fade-in", n),
      children: [
        /* @__PURE__ */ e("span", { className: "cid-badge-dot" }),
        /* @__PURE__ */ e("span", { className: "cid-badge-label", children: y() }),
        r && s.credential && /* @__PURE__ */ e("span", { className: "cid-badge-type", children: _(s.credential.credentialType) }),
        a && s.credential && s.isVerified && /* @__PURE__ */ i("span", { className: "cid-badge-expiry", children: [
          "Expires ",
          new Date(s.credential.expiresAt.toNumber() * 1e3).toLocaleDateString()
        ] })
      ]
    }
  );
}
const Ri = {
  [f.KycBasic]: "Basic KYC",
  [f.KycFull]: "Full KYC",
  [f.AccreditedInvestor]: "Accredited Investor",
  [f.QualifiedPurchaser]: "Qualified Purchaser",
  [f.BrazilianCpf]: "CPF (Brazil)",
  [f.BrazilianCnpj]: "CNPJ (Brazil)"
}, Fi = {
  [f.KycBasic]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "8", r: "4" }),
    /* @__PURE__ */ e("path", { d: "M4 20c0-4 4-6 8-6s8 2 8 6" })
  ] }),
  [f.KycFull]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "8", r: "4" }),
    /* @__PURE__ */ e("path", { d: "M4 20c0-4 4-6 8-6s8 2 8 6" }),
    /* @__PURE__ */ e("path", { d: "M16 4l2 2 4-4", strokeLinecap: "round", strokeLinejoin: "round" })
  ] }),
  [f.AccreditedInvestor]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("path", { d: "M12 2L2 7l10 5 10-5-10-5z" }),
    /* @__PURE__ */ e("path", { d: "M2 17l10 5 10-5" }),
    /* @__PURE__ */ e("path", { d: "M2 12l10 5 10-5" })
  ] }),
  [f.QualifiedPurchaser]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "2", y: "4", width: "20", height: "16", rx: "2" }),
    /* @__PURE__ */ e("path", { d: "M12 12a3 3 0 100-6 3 3 0 000 6z" }),
    /* @__PURE__ */ e("path", { d: "M6 20v-2a4 4 0 014-4h4a4 4 0 014 4v2" })
  ] }),
  [f.BrazilianCpf]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
    /* @__PURE__ */ e("path", { d: "M7 8h10M7 12h6M7 16h8" })
  ] }),
  [f.BrazilianCnpj]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }),
    /* @__PURE__ */ e("path", { d: "M9 9h6v6H9z" }),
    /* @__PURE__ */ e("path", { d: "M9 3v6M15 3v6M9 15v6M15 15v6M3 9h6M3 15h6M15 9h6M15 15h6" })
  ] })
};
function yt({
  title: t = "My Credentials",
  description: r = "Manage your verifiable credentials",
  showHeader: a = !0,
  showAddButton: n = !0,
  onAddCredential: c,
  layout: s = "full",
  className: y
}) {
  const { state: v, openModal: _, fetchCredential: o, wallet: w, config: b } = le(), [k, N] = A("overview"), [E, B] = A(!1), [P, x] = A(null), d = v.credential, h = V(() => {
    c ? c() : _();
  }, [c, _]), S = V(async () => {
    B(!0);
    try {
      await o();
    } catch (p) {
      console.error("Refresh error:", p);
    } finally {
      B(!1);
    }
  }, [o]), U = V(() => {
    if (!d) return;
    const p = d.verifiableCredential || {
      "@context": ["https://www.w3.org/2018/credentials/v1"],
      id: d.did,
      type: ["VerifiableCredential", "SolanaIdentityCredential"],
      issuer: d.issuer.toBase58(),
      issuanceDate: new Date(d.issuedAt.toNumber() * 1e3).toISOString(),
      expirationDate: new Date(d.expiresAt.toNumber() * 1e3).toISOString(),
      credentialSubject: {
        id: d.did,
        type: d.credentialType,
        holder: d.holder.toBase58()
      }
    }, g = d.didDocument ? { verifiableCredential: p, didDocument: d.didDocument } : p, F = new Blob([JSON.stringify(g, null, 2)], { type: "application/json" }), K = URL.createObjectURL(F), W = document.createElement("a");
    W.href = K, W.download = `credential-${d.holder.toBase58().slice(0, 8)}.json`, document.body.appendChild(W), W.click(), document.body.removeChild(W), URL.revokeObjectURL(K);
  }, [d]), R = async (p, g) => {
    try {
      await navigator.clipboard.writeText(p), x(g), setTimeout(() => x(null), 2e3);
    } catch (F) {
      console.error("Failed to copy:", F);
    }
  }, l = (p) => {
    switch (p) {
      case C.Active:
        return { bg: "rgba(16, 185, 129, 0.1)", color: "#10b981", label: "Active" };
      case C.Expired:
        return { bg: "rgba(245, 158, 11, 0.1)", color: "#f59e0b", label: "Expired" };
      case C.Revoked:
        return { bg: "rgba(239, 68, 68, 0.1)", color: "#ef4444", label: "Revoked" };
      case C.Suspended:
        return { bg: "rgba(107, 114, 128, 0.1)", color: "#6b7280", label: "Suspended" };
      default:
        return { bg: "rgba(107, 114, 128, 0.1)", color: "#6b7280", label: "Unknown" };
    }
  }, T = () => {
    if (!d) return 0;
    const p = d.expiresAt.toNumber() * 1e3, g = Date.now();
    return Math.ceil((p - g) / (1e3 * 60 * 60 * 24));
  }, j = (p) => new Date(p * 1e3).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
  if (!(w != null && w.publicKey))
    return /* @__PURE__ */ e("div", { className: L("cid-dash", y), children: /* @__PURE__ */ i("div", { className: "cid-dash__empty", children: [
      /* @__PURE__ */ e("div", { className: "cid-dash__empty-icon", children: /* @__PURE__ */ i("svg", { width: "64", height: "64", viewBox: "0 0 64 64", fill: "none", stroke: "currentColor", strokeWidth: "1.5", children: [
        /* @__PURE__ */ e("rect", { x: "12", y: "20", width: "40", height: "28", rx: "4" }),
        /* @__PURE__ */ e("circle", { cx: "32", cy: "34", r: "8" }),
        /* @__PURE__ */ e("path", { d: "M28 34l3 3 5-5", strokeLinecap: "round", strokeLinejoin: "round" })
      ] }) }),
      /* @__PURE__ */ e("h2", { children: "Connect Your Wallet" }),
      /* @__PURE__ */ e("p", { children: "Connect your Solana wallet to view and manage your verifiable credentials." })
    ] }) });
  if (v.loading)
    return /* @__PURE__ */ e("div", { className: L("cid-dash", y), children: /* @__PURE__ */ i("div", { className: "cid-dash__loading", children: [
      /* @__PURE__ */ e("div", { className: "cid-dash__spinner" }),
      /* @__PURE__ */ e("p", { children: "Loading credentials..." })
    ] }) });
  if (!d)
    return /* @__PURE__ */ e("div", { className: L("cid-dash", y), children: /* @__PURE__ */ i("div", { className: "cid-dash__empty", children: [
      /* @__PURE__ */ e("div", { className: "cid-dash__empty-icon cid-dash__empty-icon--action", children: /* @__PURE__ */ i("svg", { width: "64", height: "64", viewBox: "0 0 64 64", fill: "none", stroke: "currentColor", strokeWidth: "1.5", children: [
        /* @__PURE__ */ e("path", { d: "M32 8L8 20v16c0 14 10 26 24 28 14-2 24-14 24-28V20L32 8z" }),
        /* @__PURE__ */ e("path", { d: "M24 32l6 6 10-10", strokeLinecap: "round", strokeLinejoin: "round" })
      ] }) }),
      /* @__PURE__ */ e("h2", { children: "No Credentials Yet" }),
      /* @__PURE__ */ e("p", { children: "Get verified to access decentralized services and prove your identity on-chain." }),
      n && /* @__PURE__ */ i("button", { className: "cid-dash__cta-btn", onClick: h, children: [
        /* @__PURE__ */ e("svg", { width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M10 4v12M4 10h12" }) }),
        "Get Verified"
      ] })
    ] }) });
  const H = l(d.status), I = T(), u = I > 0 && I <= 30;
  return /* @__PURE__ */ i("div", { className: L("cid-dash", `cid-dash--${s}`, y), children: [
    a && /* @__PURE__ */ i("div", { className: "cid-dash__header", children: [
      /* @__PURE__ */ i("div", { className: "cid-dash__header-left", children: [
        /* @__PURE__ */ e("h1", { className: "cid-dash__title", children: t }),
        /* @__PURE__ */ e("p", { className: "cid-dash__subtitle", children: r })
      ] }),
      /* @__PURE__ */ i("div", { className: "cid-dash__header-right", children: [
        /* @__PURE__ */ e(
          "button",
          {
            className: "cid-dash__icon-btn",
            onClick: S,
            disabled: E,
            title: "Refresh",
            children: /* @__PURE__ */ i(
              "svg",
              {
                width: "18",
                height: "18",
                viewBox: "0 0 18 18",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "2",
                className: E ? "cid-dash__spinning" : "",
                children: [
                  /* @__PURE__ */ e("path", { d: "M1.5 9a7.5 7.5 0 0113.5-4.5M16.5 9a7.5 7.5 0 01-13.5 4.5" }),
                  /* @__PURE__ */ e("path", { d: "M15 2v4h-4M3 16v-4h4", strokeLinecap: "round", strokeLinejoin: "round" })
                ]
              }
            )
          }
        ),
        n && /* @__PURE__ */ i("button", { className: "cid-dash__add-btn", onClick: h, children: [
          /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M8 3v10M3 8h10" }) }),
          "New Credential"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ e("div", { className: "cid-dash__content", children: /* @__PURE__ */ i("div", { className: "cid-dash__card", children: [
      /* @__PURE__ */ i("div", { className: "cid-dash__card-header", children: [
        /* @__PURE__ */ i("div", { className: "cid-dash__card-visual", children: [
          /* @__PURE__ */ e("div", { className: "cid-dash__card-icon", children: Fi[d.credentialType] }),
          /* @__PURE__ */ e("div", { className: "cid-dash__card-pattern" })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-dash__card-info", children: [
          /* @__PURE__ */ e("div", { className: "cid-dash__card-type", children: Ri[d.credentialType] }),
          /* @__PURE__ */ e(
            "span",
            {
              className: "cid-dash__card-status",
              style: { background: H.bg, color: H.color },
              children: H.label
            }
          )
        ] })
      ] }),
      u && d.status === C.Active && /* @__PURE__ */ i("div", { className: "cid-dash__card-warning", children: [
        /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
          /* @__PURE__ */ e("circle", { cx: "8", cy: "8", r: "6" }),
          /* @__PURE__ */ e("path", { d: "M8 5v3M8 10h.01" })
        ] }),
        /* @__PURE__ */ i("span", { children: [
          "Expires in ",
          I,
          " days"
        ] })
      ] }),
      /* @__PURE__ */ i("div", { className: "cid-dash__tabs", children: [
        /* @__PURE__ */ e(
          "button",
          {
            className: L("cid-dash__tab", k === "overview" && "cid-dash__tab--active"),
            onClick: () => N("overview"),
            children: "Overview"
          }
        ),
        /* @__PURE__ */ e(
          "button",
          {
            className: L("cid-dash__tab", k === "details" && "cid-dash__tab--active"),
            onClick: () => N("details"),
            children: "On-Chain"
          }
        ),
        /* @__PURE__ */ e(
          "button",
          {
            className: L("cid-dash__tab", k === "vc" && "cid-dash__tab--active"),
            onClick: () => N("vc"),
            children: "W3C VC"
          }
        )
      ] }),
      /* @__PURE__ */ i("div", { className: "cid-dash__tab-content", children: [
        k === "overview" && /* @__PURE__ */ i("div", { className: "cid-dash__overview", children: [
          /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
            /* @__PURE__ */ e("label", { children: "Decentralized Identifier (DID)" }),
            /* @__PURE__ */ i("div", { className: "cid-dash__field-value cid-dash__field-value--mono", children: [
              /* @__PURE__ */ e("span", { children: d.did }),
              /* @__PURE__ */ e(
                "button",
                {
                  className: "cid-dash__copy-btn",
                  onClick: () => R(d.did, "did"),
                  children: P === "did" ? /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M11 4L5.5 9.5 3 7" }) }) : /* @__PURE__ */ i("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
                    /* @__PURE__ */ e("rect", { x: "4", y: "4", width: "8", height: "8", rx: "1" }),
                    /* @__PURE__ */ e("path", { d: "M2 10V2h8" })
                  ] })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-dash__stats", children: [
            /* @__PURE__ */ i("div", { className: "cid-dash__stat", children: [
              /* @__PURE__ */ e("div", { className: "cid-dash__stat-icon cid-dash__stat-icon--green", children: /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M2 8l4 4 8-8" }) }) }),
              /* @__PURE__ */ i("div", { className: "cid-dash__stat-info", children: [
                /* @__PURE__ */ e("span", { className: "cid-dash__stat-label", children: "Issued" }),
                /* @__PURE__ */ e("span", { className: "cid-dash__stat-value", children: j(d.issuedAt.toNumber()) })
              ] })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-dash__stat", children: [
              /* @__PURE__ */ e("div", { className: L("cid-dash__stat-icon", u ? "cid-dash__stat-icon--yellow" : "cid-dash__stat-icon--gray"), children: /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
                /* @__PURE__ */ e("circle", { cx: "8", cy: "8", r: "6" }),
                /* @__PURE__ */ e("path", { d: "M8 5v3l2 1" })
              ] }) }),
              /* @__PURE__ */ i("div", { className: "cid-dash__stat-info", children: [
                /* @__PURE__ */ e("span", { className: "cid-dash__stat-label", children: "Expires" }),
                /* @__PURE__ */ e("span", { className: "cid-dash__stat-value", children: j(d.expiresAt.toNumber()) })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-dash__info-grid", children: [
            /* @__PURE__ */ i("div", { className: "cid-dash__info-item", children: [
              /* @__PURE__ */ e("span", { className: "cid-dash__info-label", children: "Holder" }),
              /* @__PURE__ */ i("span", { className: "cid-dash__info-value", children: [
                d.holder.toBase58().slice(0, 4),
                "...",
                d.holder.toBase58().slice(-4)
              ] })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-dash__info-item", children: [
              /* @__PURE__ */ e("span", { className: "cid-dash__info-label", children: "Issuer" }),
              /* @__PURE__ */ i("span", { className: "cid-dash__info-value", children: [
                d.issuer.toBase58().slice(0, 4),
                "...",
                d.issuer.toBase58().slice(-4)
              ] })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-dash__info-item", children: [
              /* @__PURE__ */ e("span", { className: "cid-dash__info-label", children: "Version" }),
              /* @__PURE__ */ i("span", { className: "cid-dash__info-value", children: [
                "v",
                d.version
              ] })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-dash__info-item", children: [
              /* @__PURE__ */ e("span", { className: "cid-dash__info-label", children: "Network" }),
              /* @__PURE__ */ e("span", { className: "cid-dash__info-value", children: b.network })
            ] })
          ] })
        ] }),
        k === "details" && /* @__PURE__ */ i("div", { className: "cid-dash__details", children: [
          /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
            /* @__PURE__ */ e("label", { children: "Holder Address" }),
            /* @__PURE__ */ i("div", { className: "cid-dash__field-value cid-dash__field-value--mono", children: [
              /* @__PURE__ */ e("span", { children: d.holder.toBase58() }),
              /* @__PURE__ */ e(
                "button",
                {
                  className: "cid-dash__copy-btn",
                  onClick: () => R(d.holder.toBase58(), "holder"),
                  children: P === "holder" ? "✓" : /* @__PURE__ */ i("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
                    /* @__PURE__ */ e("rect", { x: "4", y: "4", width: "8", height: "8", rx: "1" }),
                    /* @__PURE__ */ e("path", { d: "M2 10V2h8" })
                  ] })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
            /* @__PURE__ */ e("label", { children: "Issuer Address" }),
            /* @__PURE__ */ i("div", { className: "cid-dash__field-value cid-dash__field-value--mono", children: [
              /* @__PURE__ */ e("span", { children: d.issuer.toBase58() }),
              /* @__PURE__ */ e(
                "button",
                {
                  className: "cid-dash__copy-btn",
                  onClick: () => R(d.issuer.toBase58(), "issuer"),
                  children: P === "issuer" ? "✓" : /* @__PURE__ */ i("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
                    /* @__PURE__ */ e("rect", { x: "4", y: "4", width: "8", height: "8", rx: "1" }),
                    /* @__PURE__ */ e("path", { d: "M2 10V2h8" })
                  ] })
                }
              )
            ] })
          ] }),
          d.credentialPDA && /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
            /* @__PURE__ */ e("label", { children: "Credential PDA" }),
            /* @__PURE__ */ i("div", { className: "cid-dash__field-value cid-dash__field-value--mono", children: [
              /* @__PURE__ */ e("span", { children: d.credentialPDA }),
              /* @__PURE__ */ e(
                "button",
                {
                  className: "cid-dash__copy-btn",
                  onClick: () => R(d.credentialPDA || "", "pda"),
                  children: P === "pda" ? "✓" : /* @__PURE__ */ i("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
                    /* @__PURE__ */ e("rect", { x: "4", y: "4", width: "8", height: "8", rx: "1" }),
                    /* @__PURE__ */ e("path", { d: "M2 10V2h8" })
                  ] })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-dash__timestamps", children: [
            /* @__PURE__ */ i("div", { className: "cid-dash__timestamp", children: [
              /* @__PURE__ */ e("span", { children: "Issued At" }),
              /* @__PURE__ */ e("code", { children: d.issuedAt.toNumber() })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-dash__timestamp", children: [
              /* @__PURE__ */ e("span", { children: "Expires At" }),
              /* @__PURE__ */ e("code", { children: d.expiresAt.toNumber() })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-dash__timestamp", children: [
              /* @__PURE__ */ e("span", { children: "Last Verified" }),
              /* @__PURE__ */ e("code", { children: d.lastVerifiedAt.toNumber() })
            ] })
          ] }),
          d.metadataUri && /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
            /* @__PURE__ */ e("label", { children: "Metadata URI" }),
            /* @__PURE__ */ i(
              "a",
              {
                href: d.metadataUri,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "cid-dash__link",
                children: [
                  d.metadataUri,
                  /* @__PURE__ */ e("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M9 3L3 9M9 3H5M9 3v4" }) })
                ]
              }
            )
          ] })
        ] }),
        k === "vc" && /* @__PURE__ */ e("div", { className: "cid-dash__vc", children: d.verifiableCredential ? /* @__PURE__ */ i($, { children: [
          /* @__PURE__ */ i("div", { className: "cid-dash__vc-header", children: [
            /* @__PURE__ */ e("h3", { children: "W3C Verifiable Credential" }),
            /* @__PURE__ */ i(
              "a",
              {
                href: "https://www.w3.org/TR/vc-data-model/",
                target: "_blank",
                rel: "noopener noreferrer",
                className: "cid-dash__vc-link",
                children: [
                  "Learn more",
                  /* @__PURE__ */ e("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M9 3L3 9M9 3H5M9 3v4" }) })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-dash__vc-fields", children: [
            /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
              /* @__PURE__ */ e("label", { children: "Credential ID" }),
              /* @__PURE__ */ e("div", { className: "cid-dash__field-value cid-dash__field-value--mono cid-dash__field-value--small", children: /* @__PURE__ */ e("span", { children: d.verifiableCredential.id }) })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
              /* @__PURE__ */ e("label", { children: "Types" }),
              /* @__PURE__ */ e("div", { className: "cid-dash__vc-types", children: d.verifiableCredential.type.map((p, g) => /* @__PURE__ */ e("span", { className: "cid-dash__vc-type", children: p }, g)) })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
              /* @__PURE__ */ e("label", { children: "Issuer DID" }),
              /* @__PURE__ */ e("div", { className: "cid-dash__field-value cid-dash__field-value--mono cid-dash__field-value--small", children: /* @__PURE__ */ e("span", { children: typeof d.verifiableCredential.issuer == "string" ? d.verifiableCredential.issuer : d.verifiableCredential.issuer.id }) })
            ] }),
            d.verifiableCredential.proof && /* @__PURE__ */ i("div", { className: "cid-dash__field", children: [
              /* @__PURE__ */ e("label", { children: "Proof Type" }),
              /* @__PURE__ */ e("span", { className: "cid-dash__vc-proof", children: d.verifiableCredential.proof.type })
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-dash__vc-json", children: [
            /* @__PURE__ */ i("div", { className: "cid-dash__vc-json-header", children: [
              /* @__PURE__ */ e("span", { children: "Full JSON" }),
              /* @__PURE__ */ e(
                "button",
                {
                  className: "cid-dash__copy-btn",
                  onClick: () => R(JSON.stringify(d.verifiableCredential, null, 2), "json"),
                  children: P === "json" ? "Copied!" : "Copy"
                }
              )
            ] }),
            /* @__PURE__ */ e("pre", { children: JSON.stringify(d.verifiableCredential, null, 2) })
          ] })
        ] }) : /* @__PURE__ */ i("div", { className: "cid-dash__vc-empty", children: [
          /* @__PURE__ */ i("svg", { width: "48", height: "48", viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: "1.5", children: [
            /* @__PURE__ */ e("rect", { x: "8", y: "8", width: "32", height: "32", rx: "4" }),
            /* @__PURE__ */ e("path", { d: "M16 20h16M16 28h10" })
          ] }),
          /* @__PURE__ */ e("h3", { children: "W3C VC Not Available" }),
          /* @__PURE__ */ e("p", { children: "The W3C Verifiable Credential metadata is not available for this credential." })
        ] }) })
      ] }),
      /* @__PURE__ */ i("div", { className: "cid-dash__actions", children: [
        /* @__PURE__ */ i("button", { className: "cid-dash__action-btn cid-dash__action-btn--secondary", onClick: U, children: [
          /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
            /* @__PURE__ */ e("path", { d: "M8 2v8m0 0l-3-3m3 3l3-3" }),
            /* @__PURE__ */ e("path", { d: "M2 12v2h12v-2" })
          ] }),
          "Download"
        ] }),
        /* @__PURE__ */ i("button", { className: "cid-dash__action-btn cid-dash__action-btn--primary", onClick: h, children: [
          /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M8 3v10M3 8h10" }) }),
          "Add New"
        ] })
      ] })
    ] }) })
  ] });
}
const ji = {
  [f.KycBasic]: "Basic KYC",
  [f.KycFull]: "Full KYC",
  [f.AccreditedInvestor]: "Accredited Investor",
  [f.QualifiedPurchaser]: "Qualified Purchaser",
  [f.BrazilianCpf]: "CPF Verification",
  [f.BrazilianCnpj]: "CNPJ Verification"
}, Ki = {
  [f.KycBasic]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }),
    /* @__PURE__ */ e("circle", { cx: "12", cy: "7", r: "4" })
  ] }),
  [f.KycFull]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }),
    /* @__PURE__ */ e("circle", { cx: "9", cy: "7", r: "4" }),
    /* @__PURE__ */ e("path", { d: "M22 21v-2a4 4 0 0 0-3-3.87" }),
    /* @__PURE__ */ e("path", { d: "M16 3.13a4 4 0 0 1 0 7.75" })
  ] }),
  [f.AccreditedInvestor]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("path", { d: "M12 2L2 7l10 5 10-5-10-5z" }),
    /* @__PURE__ */ e("path", { d: "M2 17l10 5 10-5" }),
    /* @__PURE__ */ e("path", { d: "M2 12l10 5 10-5" })
  ] }),
  [f.QualifiedPurchaser]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "2", y: "7", width: "20", height: "14", rx: "2" }),
    /* @__PURE__ */ e("path", { d: "M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" })
  ] }),
  [f.BrazilianCpf]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
    /* @__PURE__ */ e("path", { d: "M7 8h10" }),
    /* @__PURE__ */ e("path", { d: "M7 12h6" }),
    /* @__PURE__ */ e("circle", { cx: "17", cy: "16", r: "2" })
  ] }),
  [f.BrazilianCnpj]: /* @__PURE__ */ i("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
    /* @__PURE__ */ e("path", { d: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" }),
    /* @__PURE__ */ e("polyline", { points: "9,22 9,12 15,12 15,22" })
  ] })
}, $i = {
  [C.Active]: { label: "Active", color: "#10b981", bgColor: "rgba(16, 185, 129, 0.1)" },
  [C.Expired]: { label: "Expired", color: "#f59e0b", bgColor: "rgba(245, 158, 11, 0.1)" },
  [C.Revoked]: { label: "Revoked", color: "#ef4444", bgColor: "rgba(239, 68, 68, 0.1)" },
  [C.Suspended]: { label: "Suspended", color: "#6b7280", bgColor: "rgba(107, 114, 128, 0.1)" }
};
function Ui({
  credential: t,
  variant: r = "compact",
  onClick: a,
  selected: n = !1,
  showActions: c = !1,
  onRefresh: s,
  onRevoke: y,
  onDownload: v,
  className: _
}) {
  const o = $i[t.status], w = ji[t.credentialType], b = Ki[t.credentialType], k = new Date(t.issuedAt.toNumber() * 1e3), N = new Date(t.expiresAt.toNumber() * 1e3), E = /* @__PURE__ */ new Date(), B = Math.ceil((N.getTime() - E.getTime()) / (1e3 * 60 * 60 * 24)), P = B > 0 && B <= 30, x = (h) => h.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }), d = (h) => h.length <= 12 ? h : `${h.slice(0, 6)}...${h.slice(-4)}`;
  return r === "compact" ? /* @__PURE__ */ i(
    "div",
    {
      className: L(
        "cid-credential-card",
        "cid-credential-card--compact",
        n && "cid-credential-card--selected",
        a && "cid-credential-card--clickable",
        _
      ),
      onClick: a,
      role: a ? "button" : void 0,
      tabIndex: a ? 0 : void 0,
      children: [
        /* @__PURE__ */ e("div", { className: "cid-credential-card__icon", style: { color: o.color }, children: b }),
        /* @__PURE__ */ i("div", { className: "cid-credential-card__content", children: [
          /* @__PURE__ */ i("div", { className: "cid-credential-card__header", children: [
            /* @__PURE__ */ e("span", { className: "cid-credential-card__type", children: w }),
            /* @__PURE__ */ e(
              "span",
              {
                className: "cid-credential-card__status",
                style: { color: o.color, backgroundColor: o.bgColor },
                children: o.label
              }
            )
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-credential-card__meta", children: [
            /* @__PURE__ */ i("span", { children: [
              "Issued: ",
              x(k)
            ] }),
            P && t.status === C.Active && /* @__PURE__ */ i("span", { className: "cid-credential-card__warning", children: [
              "Expires in ",
              B,
              " days"
            ] })
          ] })
        ] }),
        a && /* @__PURE__ */ e("div", { className: "cid-credential-card__arrow", children: /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M6 12l4-4-4-4" }) }) })
      ]
    }
  ) : /* @__PURE__ */ i(
    "div",
    {
      className: L(
        "cid-credential-card",
        "cid-credential-card--detailed",
        n && "cid-credential-card--selected",
        _
      ),
      children: [
        /* @__PURE__ */ i("div", { className: "cid-credential-card__header-detailed", children: [
          /* @__PURE__ */ e("div", { className: "cid-credential-card__icon-large", style: { color: o.color }, children: b }),
          /* @__PURE__ */ i("div", { className: "cid-credential-card__title-section", children: [
            /* @__PURE__ */ e("h3", { className: "cid-credential-card__title", children: w }),
            /* @__PURE__ */ e(
              "span",
              {
                className: "cid-credential-card__status",
                style: { color: o.color, backgroundColor: o.bgColor },
                children: o.label
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-credential-card__body", children: [
          /* @__PURE__ */ i("div", { className: "cid-credential-card__field", children: [
            /* @__PURE__ */ e("label", { children: "DID" }),
            /* @__PURE__ */ e("span", { className: "cid-credential-card__did", children: t.did })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-credential-card__row", children: [
            /* @__PURE__ */ i("div", { className: "cid-credential-card__field", children: [
              /* @__PURE__ */ e("label", { children: "Holder" }),
              /* @__PURE__ */ e("span", { title: t.holder.toBase58(), children: d(t.holder.toBase58()) })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-credential-card__field", children: [
              /* @__PURE__ */ e("label", { children: "Issuer" }),
              /* @__PURE__ */ e("span", { title: t.issuer.toBase58(), children: d(t.issuer.toBase58()) })
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-credential-card__row", children: [
            /* @__PURE__ */ i("div", { className: "cid-credential-card__field", children: [
              /* @__PURE__ */ e("label", { children: "Issued" }),
              /* @__PURE__ */ e("span", { children: x(k) })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-credential-card__field", children: [
              /* @__PURE__ */ e("label", { children: "Expires" }),
              /* @__PURE__ */ i("span", { className: P ? "cid-credential-card__warning" : "", children: [
                x(N),
                P && t.status === C.Active && /* @__PURE__ */ i("span", { className: "cid-credential-card__expiry-badge", children: [
                  B,
                  "d"
                ] })
              ] })
            ] })
          ] }),
          t.metadataUri && /* @__PURE__ */ i("div", { className: "cid-credential-card__field", children: [
            /* @__PURE__ */ e("label", { children: "Metadata URI" }),
            /* @__PURE__ */ i(
              "a",
              {
                href: t.metadataUri,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "cid-credential-card__link",
                children: [
                  d(t.metadataUri),
                  /* @__PURE__ */ e("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M9 3L3 9M9 3H5M9 3v4" }) })
                ]
              }
            )
          ] }),
          t.revocationReason && /* @__PURE__ */ i("div", { className: "cid-credential-card__field cid-credential-card__field--error", children: [
            /* @__PURE__ */ e("label", { children: "Revocation Reason" }),
            /* @__PURE__ */ e("span", { children: t.revocationReason })
          ] })
        ] }),
        c && /* @__PURE__ */ i("div", { className: "cid-credential-card__actions", children: [
          v && /* @__PURE__ */ i("button", { className: "cid-btn cid-btn--secondary cid-btn--sm", onClick: v, children: [
            /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
              /* @__PURE__ */ e("path", { d: "M8 2v8m0 0l-3-3m3 3l3-3" }),
              /* @__PURE__ */ e("path", { d: "M2 12v2h12v-2" })
            ] }),
            "Download"
          ] }),
          s && t.status === C.Active && /* @__PURE__ */ i("button", { className: "cid-btn cid-btn--primary cid-btn--sm", onClick: s, children: [
            /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
              /* @__PURE__ */ e("path", { d: "M2 8a6 6 0 0 1 10.32-4.15M14 8a6 6 0 0 1-10.32 4.15" }),
              /* @__PURE__ */ e("path", { d: "M12 2v2h2M4 12v2H2" })
            ] }),
            "Refresh"
          ] }),
          y && t.status === C.Active && /* @__PURE__ */ i("button", { className: "cid-btn cid-btn--danger cid-btn--sm", onClick: y, children: [
            /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
              /* @__PURE__ */ e("circle", { cx: "8", cy: "8", r: "6" }),
              /* @__PURE__ */ e("path", { d: "M10 6L6 10M6 6l4 4" })
            ] }),
            "Revoke"
          ] })
        ] })
      ]
    }
  );
}
const Oi = [
  { value: "all", label: "All Types" },
  { value: f.KycBasic, label: "Basic KYC" },
  { value: f.KycFull, label: "Full KYC" },
  { value: f.AccreditedInvestor, label: "Accredited Investor" },
  { value: f.QualifiedPurchaser, label: "Qualified Purchaser" },
  { value: f.BrazilianCpf, label: "CPF" },
  { value: f.BrazilianCnpj, label: "CNPJ" }
], zi = [
  { value: "all", label: "All Status" },
  { value: C.Active, label: "Active" },
  { value: C.Expired, label: "Expired" },
  { value: C.Revoked, label: "Revoked" },
  { value: C.Suspended, label: "Suspended" }
];
function gt({
  credentials: t,
  loading: r = !1,
  error: a = null,
  emptyMessage: n = "No credentials found",
  selectedCredential: c,
  onSelectCredential: s,
  showFilters: y = !0,
  showSearch: v = !0,
  cardVariant: _ = "compact",
  onRefresh: o,
  onRevoke: w,
  onDownload: b,
  className: k
}) {
  const [N, E] = A(""), [B, P] = A("all"), [x, d] = A("all"), [h, S] = A("newest"), U = Me(() => {
    let l = [...t];
    if (N) {
      const T = N.toLowerCase();
      l = l.filter(
        (j) => j.did.toLowerCase().includes(T) || j.holder.toBase58().toLowerCase().includes(T) || j.issuer.toBase58().toLowerCase().includes(T)
      );
    }
    return B !== "all" && (l = l.filter((T) => T.credentialType === B)), x !== "all" && (l = l.filter((T) => T.status === x)), l.sort((T, j) => {
      switch (h) {
        case "newest":
          return j.issuedAt.toNumber() - T.issuedAt.toNumber();
        case "oldest":
          return T.issuedAt.toNumber() - j.issuedAt.toNumber();
        case "expiring":
          return T.expiresAt.toNumber() - j.expiresAt.toNumber();
        default:
          return 0;
      }
    }), l;
  }, [t, N, B, x, h]), R = Me(() => ({
    total: t.length,
    active: t.filter((l) => l.status === C.Active).length,
    expired: t.filter((l) => l.status === C.Expired).length,
    revoked: t.filter((l) => l.status === C.Revoked).length
  }), [t]);
  return r ? /* @__PURE__ */ e("div", { className: L("cid-credential-list", "cid-credential-list--loading", k), children: /* @__PURE__ */ e("div", { className: "cid-credential-list__skeleton", children: [1, 2, 3].map((l) => /* @__PURE__ */ i("div", { className: "cid-credential-list__skeleton-item", children: [
    /* @__PURE__ */ e("div", { className: "cid-credential-list__skeleton-icon" }),
    /* @__PURE__ */ i("div", { className: "cid-credential-list__skeleton-content", children: [
      /* @__PURE__ */ e("div", { className: "cid-credential-list__skeleton-line" }),
      /* @__PURE__ */ e("div", { className: "cid-credential-list__skeleton-line cid-credential-list__skeleton-line--short" })
    ] })
  ] }, l)) }) }) : a ? /* @__PURE__ */ e("div", { className: L("cid-credential-list", "cid-credential-list--error", k), children: /* @__PURE__ */ i("div", { className: "cid-credential-list__error", children: [
    /* @__PURE__ */ i("svg", { width: "48", height: "48", viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
      /* @__PURE__ */ e("circle", { cx: "24", cy: "24", r: "20" }),
      /* @__PURE__ */ e("path", { d: "M24 16v8" }),
      /* @__PURE__ */ e("circle", { cx: "24", cy: "32", r: "1", fill: "currentColor" })
    ] }),
    /* @__PURE__ */ e("h3", { children: "Error Loading Credentials" }),
    /* @__PURE__ */ e("p", { children: a })
  ] }) }) : /* @__PURE__ */ i("div", { className: L("cid-credential-list", k), children: [
    /* @__PURE__ */ i("div", { className: "cid-credential-list__stats", children: [
      /* @__PURE__ */ i("div", { className: "cid-credential-list__stat", children: [
        /* @__PURE__ */ e("span", { className: "cid-credential-list__stat-value", children: R.total }),
        /* @__PURE__ */ e("span", { className: "cid-credential-list__stat-label", children: "Total" })
      ] }),
      /* @__PURE__ */ i("div", { className: "cid-credential-list__stat cid-credential-list__stat--active", children: [
        /* @__PURE__ */ e("span", { className: "cid-credential-list__stat-value", children: R.active }),
        /* @__PURE__ */ e("span", { className: "cid-credential-list__stat-label", children: "Active" })
      ] }),
      /* @__PURE__ */ i("div", { className: "cid-credential-list__stat cid-credential-list__stat--expired", children: [
        /* @__PURE__ */ e("span", { className: "cid-credential-list__stat-value", children: R.expired }),
        /* @__PURE__ */ e("span", { className: "cid-credential-list__stat-label", children: "Expired" })
      ] }),
      /* @__PURE__ */ i("div", { className: "cid-credential-list__stat cid-credential-list__stat--revoked", children: [
        /* @__PURE__ */ e("span", { className: "cid-credential-list__stat-value", children: R.revoked }),
        /* @__PURE__ */ e("span", { className: "cid-credential-list__stat-label", children: "Revoked" })
      ] })
    ] }),
    (y || v) && /* @__PURE__ */ i("div", { className: "cid-credential-list__filters", children: [
      v && /* @__PURE__ */ i("div", { className: "cid-credential-list__search", children: [
        /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
          /* @__PURE__ */ e("circle", { cx: "7", cy: "7", r: "5" }),
          /* @__PURE__ */ e("path", { d: "M14 14l-3-3" })
        ] }),
        /* @__PURE__ */ e(
          "input",
          {
            type: "text",
            placeholder: "Search by DID, holder, or issuer...",
            value: N,
            onChange: (l) => E(l.target.value),
            className: "cid-credential-list__search-input"
          }
        ),
        N && /* @__PURE__ */ e(
          "button",
          {
            className: "cid-credential-list__search-clear",
            onClick: () => E(""),
            "aria-label": "Clear search",
            children: /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M10 4L4 10M4 4l6 6" }) })
          }
        )
      ] }),
      y && /* @__PURE__ */ i("div", { className: "cid-credential-list__filter-row", children: [
        /* @__PURE__ */ e(
          "select",
          {
            value: B,
            onChange: (l) => P(l.target.value),
            className: "cid-credential-list__select",
            children: Oi.map((l) => /* @__PURE__ */ e("option", { value: l.value, children: l.label }, l.value))
          }
        ),
        /* @__PURE__ */ e(
          "select",
          {
            value: x,
            onChange: (l) => d(l.target.value),
            className: "cid-credential-list__select",
            children: zi.map((l) => /* @__PURE__ */ e("option", { value: l.value, children: l.label }, l.value))
          }
        ),
        /* @__PURE__ */ i(
          "select",
          {
            value: h,
            onChange: (l) => S(l.target.value),
            className: "cid-credential-list__select",
            children: [
              /* @__PURE__ */ e("option", { value: "newest", children: "Newest First" }),
              /* @__PURE__ */ e("option", { value: "oldest", children: "Oldest First" }),
              /* @__PURE__ */ e("option", { value: "expiring", children: "Expiring Soon" })
            ]
          }
        )
      ] })
    ] }),
    (N || B !== "all" || x !== "all") && /* @__PURE__ */ i("div", { className: "cid-credential-list__results", children: [
      "Showing ",
      U.length,
      " of ",
      t.length,
      " credentials",
      (N || B !== "all" || x !== "all") && /* @__PURE__ */ e(
        "button",
        {
          className: "cid-credential-list__clear-filters",
          onClick: () => {
            E(""), P("all"), d("all");
          },
          children: "Clear filters"
        }
      )
    ] }),
    /* @__PURE__ */ e("div", { className: "cid-credential-list__items", children: U.length === 0 ? /* @__PURE__ */ i("div", { className: "cid-credential-list__empty", children: [
      /* @__PURE__ */ i("svg", { width: "64", height: "64", viewBox: "0 0 64 64", fill: "none", stroke: "currentColor", strokeWidth: "1.5", children: [
        /* @__PURE__ */ e("rect", { x: "8", y: "16", width: "48", height: "32", rx: "4" }),
        /* @__PURE__ */ e("path", { d: "M8 24h48" }),
        /* @__PURE__ */ e("path", { d: "M16 32h16" }),
        /* @__PURE__ */ e("path", { d: "M16 38h8" }),
        /* @__PURE__ */ e("circle", { cx: "44", cy: "36", r: "4" })
      ] }),
      /* @__PURE__ */ e("h3", { children: n }),
      /* @__PURE__ */ e("p", { children: N || B !== "all" || x !== "all" ? "Try adjusting your filters" : "Get started by verifying your identity" })
    ] }) : U.map((l) => /* @__PURE__ */ e(
      Ui,
      {
        credential: l,
        variant: _,
        selected: (c == null ? void 0 : c.did) === l.did,
        onClick: s ? () => s(l) : void 0,
        showActions: _ === "detailed",
        onRefresh: o ? () => o(l) : void 0,
        onRevoke: w ? () => w(l) : void 0,
        onDownload: b ? () => b(l) : void 0
      },
      l.did
    )) })
  ] });
}
const Ji = {
  [f.KycBasic]: "Basic KYC Verification",
  [f.KycFull]: "Full KYC Verification",
  [f.AccreditedInvestor]: "Accredited Investor",
  [f.QualifiedPurchaser]: "Qualified Purchaser",
  [f.BrazilianCpf]: "CPF Verification (Brazil)",
  [f.BrazilianCnpj]: "CNPJ Verification (Brazil)"
}, qi = {
  [f.KycBasic]: "Basic identity verification through email and document validation.",
  [f.KycFull]: "Comprehensive identity verification with document and biometric checks.",
  [f.AccreditedInvestor]: "Verified accredited investor status per SEC regulations.",
  [f.QualifiedPurchaser]: "Verified qualified purchaser status for sophisticated investments.",
  [f.BrazilianCpf]: "Brazilian individual taxpayer registry (CPF) verification.",
  [f.BrazilianCnpj]: "Brazilian corporate taxpayer registry (CNPJ) verification."
}, Yi = {
  [C.Active]: {
    label: "Active",
    color: "#10b981",
    bgColor: "rgba(16, 185, 129, 0.1)",
    description: "This credential is valid and can be used for verification."
  },
  [C.Expired]: {
    label: "Expired",
    color: "#f59e0b",
    bgColor: "rgba(245, 158, 11, 0.1)",
    description: "This credential has expired and needs to be renewed."
  },
  [C.Revoked]: {
    label: "Revoked",
    color: "#ef4444",
    bgColor: "rgba(239, 68, 68, 0.1)",
    description: "This credential has been revoked and is no longer valid."
  },
  [C.Suspended]: {
    label: "Suspended",
    color: "#6b7280",
    bgColor: "rgba(107, 114, 128, 0.1)",
    description: "This credential is temporarily suspended."
  }
};
function bt({
  credential: t,
  onRefresh: r,
  onRevoke: a,
  onDownload: n,
  onClose: c,
  showClose: s = !0,
  className: y
}) {
  const [v, _] = A("overview"), [o, w] = A(null), b = Yi[t.status], k = Ji[t.credentialType], N = qi[t.credentialType], E = new Date(t.issuedAt.toNumber() * 1e3), B = new Date(t.expiresAt.toNumber() * 1e3), P = new Date(t.lastVerifiedAt.toNumber() * 1e3), x = /* @__PURE__ */ new Date(), d = Math.ceil((B.getTime() - x.getTime()) / (1e3 * 60 * 60 * 24)), h = d > 0 && d <= 30, S = (l) => l.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }), U = async (l, T) => {
    try {
      await navigator.clipboard.writeText(l), w(T), setTimeout(() => w(null), 2e3);
    } catch (j) {
      console.error("Failed to copy:", j);
    }
  }, R = ({ text: l, field: T }) => /* @__PURE__ */ e(
    "button",
    {
      className: "cid-details__copy-btn",
      onClick: () => U(l, T),
      title: "Copy to clipboard",
      children: o === T ? /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M11 4L5.5 9.5 3 7" }) }) : /* @__PURE__ */ i("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
        /* @__PURE__ */ e("rect", { x: "4", y: "4", width: "8", height: "8", rx: "1" }),
        /* @__PURE__ */ e("path", { d: "M2 10V2h8" })
      ] })
    }
  );
  return /* @__PURE__ */ i("div", { className: L("cid-details", y), children: [
    /* @__PURE__ */ i("div", { className: "cid-details__header", children: [
      /* @__PURE__ */ i("div", { className: "cid-details__header-content", children: [
        /* @__PURE__ */ e("h2", { className: "cid-details__title", children: k }),
        /* @__PURE__ */ e(
          "span",
          {
            className: "cid-details__status",
            style: { color: b.color, backgroundColor: b.bgColor },
            children: b.label
          }
        )
      ] }),
      s && c && /* @__PURE__ */ e("button", { className: "cid-details__close", onClick: c, "aria-label": "Close", children: /* @__PURE__ */ e("svg", { width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M14 6L6 14M6 6l8 8" }) }) })
    ] }),
    (t.status !== C.Active || h) && /* @__PURE__ */ i(
      "div",
      {
        className: "cid-details__banner",
        style: { borderColor: b.color, backgroundColor: b.bgColor },
        children: [
          /* @__PURE__ */ e("svg", { width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", stroke: b.color, strokeWidth: "2", children: t.status === C.Active ? /* @__PURE__ */ i($, { children: [
            /* @__PURE__ */ e("circle", { cx: "10", cy: "10", r: "8" }),
            /* @__PURE__ */ e("path", { d: "M10 6v4" }),
            /* @__PURE__ */ e("circle", { cx: "10", cy: "13", r: "0.5", fill: b.color })
          ] }) : /* @__PURE__ */ i($, { children: [
            /* @__PURE__ */ e("circle", { cx: "10", cy: "10", r: "8" }),
            /* @__PURE__ */ e("path", { d: "M10 7v3" }),
            /* @__PURE__ */ e("circle", { cx: "10", cy: "13", r: "0.5", fill: b.color })
          ] }) }),
          /* @__PURE__ */ i("div", { children: [
            /* @__PURE__ */ e("strong", { children: h && t.status === C.Active ? `Expires in ${d} days` : b.label }),
            /* @__PURE__ */ e("p", { children: b.description })
          ] })
        ]
      }
    ),
    /* @__PURE__ */ i("div", { className: "cid-details__tabs", children: [
      /* @__PURE__ */ e(
        "button",
        {
          className: L("cid-details__tab", v === "overview" && "cid-details__tab--active"),
          onClick: () => _("overview"),
          children: "Overview"
        }
      ),
      /* @__PURE__ */ e(
        "button",
        {
          className: L("cid-details__tab", v === "technical" && "cid-details__tab--active"),
          onClick: () => _("technical"),
          children: "On-Chain"
        }
      ),
      /* @__PURE__ */ e(
        "button",
        {
          className: L("cid-details__tab", v === "vc" && "cid-details__tab--active"),
          onClick: () => _("vc"),
          children: "W3C VC"
        }
      ),
      /* @__PURE__ */ e(
        "button",
        {
          className: L("cid-details__tab", v === "history" && "cid-details__tab--active"),
          onClick: () => _("history"),
          children: "History"
        }
      )
    ] }),
    /* @__PURE__ */ i("div", { className: "cid-details__content", children: [
      v === "overview" && /* @__PURE__ */ i("div", { className: "cid-details__overview", children: [
        /* @__PURE__ */ i("div", { className: "cid-details__section", children: [
          /* @__PURE__ */ e("h3", { children: "About This Credential" }),
          /* @__PURE__ */ e("p", { children: N })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-details__section", children: [
          /* @__PURE__ */ e("h3", { children: "Validity Period" }),
          /* @__PURE__ */ i("div", { className: "cid-details__timeline", children: [
            /* @__PURE__ */ i("div", { className: "cid-details__timeline-item", children: [
              /* @__PURE__ */ e("div", { className: "cid-details__timeline-dot cid-details__timeline-dot--issued" }),
              /* @__PURE__ */ i("div", { className: "cid-details__timeline-content", children: [
                /* @__PURE__ */ e("span", { className: "cid-details__timeline-label", children: "Issued" }),
                /* @__PURE__ */ e("span", { className: "cid-details__timeline-date", children: S(E) })
              ] })
            ] }),
            /* @__PURE__ */ e("div", { className: "cid-details__timeline-line" }),
            /* @__PURE__ */ i("div", { className: "cid-details__timeline-item", children: [
              /* @__PURE__ */ e(
                "div",
                {
                  className: L(
                    "cid-details__timeline-dot",
                    h ? "cid-details__timeline-dot--warning" : "cid-details__timeline-dot--expires"
                  )
                }
              ),
              /* @__PURE__ */ i("div", { className: "cid-details__timeline-content", children: [
                /* @__PURE__ */ e("span", { className: "cid-details__timeline-label", children: B < x ? "Expired" : "Expires" }),
                /* @__PURE__ */ e("span", { className: "cid-details__timeline-date", children: S(B) })
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-details__section", children: [
          /* @__PURE__ */ e("h3", { children: "Decentralized Identifier (DID)" }),
          /* @__PURE__ */ i("div", { className: "cid-details__field-box", children: [
            /* @__PURE__ */ e("code", { className: "cid-details__did", children: t.did }),
            /* @__PURE__ */ e(R, { text: t.did, field: "did" })
          ] })
        ] })
      ] }),
      v === "technical" && /* @__PURE__ */ i("div", { className: "cid-details__technical", children: [
        /* @__PURE__ */ i("div", { className: "cid-details__field-group", children: [
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Holder Address" }),
            /* @__PURE__ */ i("div", { className: "cid-details__field-value", children: [
              /* @__PURE__ */ e("code", { children: t.holder.toBase58() }),
              /* @__PURE__ */ e(R, { text: t.holder.toBase58(), field: "holder" })
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Issuer Address" }),
            /* @__PURE__ */ i("div", { className: "cid-details__field-value", children: [
              /* @__PURE__ */ e("code", { children: t.issuer.toBase58() }),
              /* @__PURE__ */ e(R, { text: t.issuer.toBase58(), field: "issuer" })
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Credential Type" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.credentialType }) })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Status" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.status }) })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Version" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.version }) })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "PDA Bump" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.bump }) })
          ] }),
          t.metadataUri && /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Metadata URI" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ i(
              "a",
              {
                href: t.metadataUri,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "cid-details__link",
                children: [
                  t.metadataUri,
                  /* @__PURE__ */ e("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M9 3L3 9M9 3H5M9 3v4" }) })
                ]
              }
            ) })
          ] }),
          t.revocationReason && /* @__PURE__ */ i("div", { className: "cid-details__field cid-details__field--error", children: [
            /* @__PURE__ */ e("label", { children: "Revocation Reason" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("span", { children: t.revocationReason }) })
          ] })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-details__section", children: [
          /* @__PURE__ */ e("h3", { children: "Timestamps (Unix)" }),
          /* @__PURE__ */ i("div", { className: "cid-details__timestamps", children: [
            /* @__PURE__ */ i("div", { className: "cid-details__timestamp", children: [
              /* @__PURE__ */ e("span", { children: "Issued At" }),
              /* @__PURE__ */ e("code", { children: t.issuedAt.toNumber() })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-details__timestamp", children: [
              /* @__PURE__ */ e("span", { children: "Expires At" }),
              /* @__PURE__ */ e("code", { children: t.expiresAt.toNumber() })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-details__timestamp", children: [
              /* @__PURE__ */ e("span", { children: "Last Verified" }),
              /* @__PURE__ */ e("code", { children: t.lastVerifiedAt.toNumber() })
            ] })
          ] })
        ] })
      ] }),
      v === "vc" && /* @__PURE__ */ e("div", { className: "cid-details__vc", children: t.verifiableCredential ? /* @__PURE__ */ i($, { children: [
        /* @__PURE__ */ i("div", { className: "cid-details__section", children: [
          /* @__PURE__ */ e("h3", { children: "W3C Verifiable Credential" }),
          /* @__PURE__ */ i("p", { className: "cid-details__vc-intro", children: [
            "This is a W3C compliant Verifiable Credential following the",
            " ",
            /* @__PURE__ */ e("a", { href: "https://www.w3.org/TR/vc-data-model/", target: "_blank", rel: "noopener noreferrer", children: "VC Data Model" })
          ] })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-details__field-group", children: [
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Credential ID" }),
            /* @__PURE__ */ i("div", { className: "cid-details__field-value", children: [
              /* @__PURE__ */ e("code", { children: t.verifiableCredential.id }),
              /* @__PURE__ */ e(R, { text: t.verifiableCredential.id, field: "vc-id" })
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Type" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.verifiableCredential.type.join(", ") }) })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Issuer DID" }),
            /* @__PURE__ */ i("div", { className: "cid-details__field-value", children: [
              /* @__PURE__ */ e("code", { children: typeof t.verifiableCredential.issuer == "string" ? t.verifiableCredential.issuer : t.verifiableCredential.issuer.id }),
              /* @__PURE__ */ e(
                R,
                {
                  text: typeof t.verifiableCredential.issuer == "string" ? t.verifiableCredential.issuer : t.verifiableCredential.issuer.id,
                  field: "issuer-did"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Holder DID (Subject)" }),
            /* @__PURE__ */ i("div", { className: "cid-details__field-value", children: [
              /* @__PURE__ */ e("code", { children: t.verifiableCredential.credentialSubject.id }),
              /* @__PURE__ */ e(R, { text: t.verifiableCredential.credentialSubject.id, field: "holder-did" })
            ] })
          ] }),
          /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Issuance Date" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.verifiableCredential.issuanceDate }) })
          ] }),
          t.verifiableCredential.expirationDate && /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
            /* @__PURE__ */ e("label", { children: "Expiration Date" }),
            /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.verifiableCredential.expirationDate }) })
          ] })
        ] }),
        t.verifiableCredential.credentialSubject && /* @__PURE__ */ i("div", { className: "cid-details__section", children: [
          /* @__PURE__ */ e("h3", { children: "Credential Subject" }),
          /* @__PURE__ */ i("div", { className: "cid-details__json-box", children: [
            /* @__PURE__ */ e("pre", { children: JSON.stringify(
              Object.fromEntries(
                Object.entries(t.verifiableCredential.credentialSubject).filter(
                  ([l]) => l !== "id"
                )
              ),
              null,
              2
            ) }),
            /* @__PURE__ */ e(
              R,
              {
                text: JSON.stringify(t.verifiableCredential.credentialSubject, null, 2),
                field: "subject"
              }
            )
          ] })
        ] }),
        t.verifiableCredential.proof && /* @__PURE__ */ i("div", { className: "cid-details__section", children: [
          /* @__PURE__ */ e("h3", { children: "Cryptographic Proof" }),
          /* @__PURE__ */ i("div", { className: "cid-details__field-group", children: [
            /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
              /* @__PURE__ */ e("label", { children: "Proof Type" }),
              /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.verifiableCredential.proof.type }) })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
              /* @__PURE__ */ e("label", { children: "Created" }),
              /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.verifiableCredential.proof.created }) })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
              /* @__PURE__ */ e("label", { children: "Verification Method" }),
              /* @__PURE__ */ e("div", { className: "cid-details__field-value", children: /* @__PURE__ */ e("code", { children: t.verifiableCredential.proof.verificationMethod }) })
            ] }),
            /* @__PURE__ */ i("div", { className: "cid-details__field", children: [
              /* @__PURE__ */ e("label", { children: "Proof Value (Signature)" }),
              /* @__PURE__ */ i("div", { className: "cid-details__field-value", children: [
                /* @__PURE__ */ i("code", { className: "cid-details__proof-value", children: [
                  t.verifiableCredential.proof.proofValue.slice(0, 32),
                  "..."
                ] }),
                /* @__PURE__ */ e(R, { text: t.verifiableCredential.proof.proofValue, field: "proof" })
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ i("div", { className: "cid-details__section", children: [
          /* @__PURE__ */ e("h3", { children: "Full W3C VC JSON" }),
          /* @__PURE__ */ i("div", { className: "cid-details__json-box cid-details__json-box--full", children: [
            /* @__PURE__ */ e("pre", { children: JSON.stringify(t.verifiableCredential, null, 2) }),
            /* @__PURE__ */ e(R, { text: JSON.stringify(t.verifiableCredential, null, 2), field: "full-vc" })
          ] })
        ] })
      ] }) : /* @__PURE__ */ i("div", { className: "cid-details__vc-empty", children: [
        /* @__PURE__ */ i("svg", { width: "48", height: "48", viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: "1.5", children: [
          /* @__PURE__ */ e("rect", { x: "8", y: "8", width: "32", height: "32", rx: "4" }),
          /* @__PURE__ */ e("path", { d: "M16 20h16M16 28h10" })
        ] }),
        /* @__PURE__ */ e("h3", { children: "W3C VC Not Available" }),
        /* @__PURE__ */ e("p", { children: "This credential was issued without W3C Verifiable Credential metadata. The on-chain data is still valid for verification." })
      ] }) }),
      v === "history" && /* @__PURE__ */ e("div", { className: "cid-details__history", children: /* @__PURE__ */ i("div", { className: "cid-details__history-list", children: [
        /* @__PURE__ */ i("div", { className: "cid-details__history-item", children: [
          /* @__PURE__ */ e("div", { className: "cid-details__history-icon cid-details__history-icon--issued", children: /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M8 3v10M3 8h10" }) }) }),
          /* @__PURE__ */ i("div", { className: "cid-details__history-content", children: [
            /* @__PURE__ */ e("span", { className: "cid-details__history-title", children: "Credential Issued" }),
            /* @__PURE__ */ e("span", { className: "cid-details__history-date", children: S(E) }),
            /* @__PURE__ */ i("span", { className: "cid-details__history-meta", children: [
              "Issued by ",
              t.issuer.toBase58().slice(0, 8),
              "..."
            ] })
          ] })
        ] }),
        P.getTime() !== E.getTime() && /* @__PURE__ */ i("div", { className: "cid-details__history-item", children: [
          /* @__PURE__ */ e("div", { className: "cid-details__history-icon cid-details__history-icon--verified", children: /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("path", { d: "M13 4L6 11 3 8" }) }) }),
          /* @__PURE__ */ i("div", { className: "cid-details__history-content", children: [
            /* @__PURE__ */ e("span", { className: "cid-details__history-title", children: "Last Verified" }),
            /* @__PURE__ */ e("span", { className: "cid-details__history-date", children: S(P) })
          ] })
        ] }),
        t.status === C.Revoked && /* @__PURE__ */ i("div", { className: "cid-details__history-item", children: [
          /* @__PURE__ */ e("div", { className: "cid-details__history-icon cid-details__history-icon--revoked", children: /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
            /* @__PURE__ */ e("circle", { cx: "8", cy: "8", r: "6" }),
            /* @__PURE__ */ e("path", { d: "M10 6L6 10M6 6l4 4" })
          ] }) }),
          /* @__PURE__ */ i("div", { className: "cid-details__history-content", children: [
            /* @__PURE__ */ e("span", { className: "cid-details__history-title", children: "Credential Revoked" }),
            /* @__PURE__ */ e("span", { className: "cid-details__history-meta", children: t.revocationReason })
          ] })
        ] }),
        t.status === C.Expired && /* @__PURE__ */ i("div", { className: "cid-details__history-item", children: [
          /* @__PURE__ */ e("div", { className: "cid-details__history-icon cid-details__history-icon--expired", children: /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
            /* @__PURE__ */ e("circle", { cx: "8", cy: "8", r: "6" }),
            /* @__PURE__ */ e("path", { d: "M8 5v3l2 2" })
          ] }) }),
          /* @__PURE__ */ i("div", { className: "cid-details__history-content", children: [
            /* @__PURE__ */ e("span", { className: "cid-details__history-title", children: "Credential Expired" }),
            /* @__PURE__ */ e("span", { className: "cid-details__history-date", children: S(B) })
          ] })
        ] })
      ] }) })
    ] }),
    /* @__PURE__ */ i("div", { className: "cid-details__actions", children: [
      n && /* @__PURE__ */ i("button", { className: "cid-btn cid-btn--secondary", onClick: n, children: [
        /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
          /* @__PURE__ */ e("path", { d: "M8 2v8m0 0l-3-3m3 3l3-3" }),
          /* @__PURE__ */ e("path", { d: "M2 12v2h12v-2" })
        ] }),
        "Download VC"
      ] }),
      r && t.status === C.Active && /* @__PURE__ */ i("button", { className: "cid-btn cid-btn--primary", onClick: r, children: [
        /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
          /* @__PURE__ */ e("path", { d: "M2 8a6 6 0 0 1 10.32-4.15M14 8a6 6 0 0 1-10.32 4.15" }),
          /* @__PURE__ */ e("path", { d: "M12 2v2h2M4 12v2H2" })
        ] }),
        "Refresh"
      ] }),
      a && t.status === C.Active && /* @__PURE__ */ i("button", { className: "cid-btn cid-btn--danger", onClick: a, children: [
        /* @__PURE__ */ i("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
          /* @__PURE__ */ e("circle", { cx: "8", cy: "8", r: "6" }),
          /* @__PURE__ */ e("path", { d: "M10 6L6 10M6 6l4 4" })
        ] }),
        "Revoke"
      ] })
    ] })
  ] });
}
function _t() {
  const { state: t } = le();
  return Me(() => {
    const r = t.credential, a = Date.now();
    if (!r)
      return {
        isValid: !1,
        isLoading: t.loading,
        hasCredential: !1,
        isExpired: !1,
        isRevoked: !1,
        isSuspended: !1,
        timeUntilExpiry: null,
        expiryString: null,
        did: null,
        credentialType: null
      };
    const n = r.expiresAt.toNumber() * 1e3, c = n < a, s = c ? null : n - a, y = () => {
      if (c) return "Expired";
      if (!s) return null;
      const v = Math.floor(s / (1e3 * 60 * 60 * 24)), _ = Math.floor(s % (1e3 * 60 * 60 * 24) / (1e3 * 60 * 60));
      return v > 30 ? `${Math.floor(v / 30)} months` : v > 0 ? `${v} days` : _ > 0 ? `${_} hours` : "Less than 1 hour";
    };
    return {
      isValid: t.isVerified,
      isLoading: t.loading,
      hasCredential: !0,
      isExpired: c,
      isRevoked: r.status === C.Revoked,
      isSuspended: r.status === C.Suspended,
      timeUntilExpiry: s,
      expiryString: y(),
      did: r.did,
      credentialType: r.credentialType
    };
  }, [t]);
}
function Nt(t) {
  const { state: r, hasValidCredential: a, openModal: n } = le();
  if (r.loading)
    throw new Promise(() => {
    });
  if (!a(t))
    throw n(), new Error("Valid credential required");
  return r.credential;
}
function Ct(t = {}) {
  const r = yi(), [a, n] = A(null), [c, s] = A([]), [y, v] = A(!1), [_, o] = A(null), [w, b] = A(!1), k = V(async () => {
    if (!t.apiEndpoint) {
      o("API endpoint not configured");
      return;
    }
    v(!0), o(null);
    try {
      const d = await fetch(`${t.apiEndpoint}/api/network/info`);
      if (!d.ok)
        throw new Error("Failed to fetch network status");
      const h = await d.json();
      h.success && h.network && n({
        isActive: h.network.isActive,
        admin: h.network.admin,
        name: h.network.name,
        totalCredentials: parseInt(h.network.totalCredentialsIssued),
        activeCredentials: parseInt(h.network.activeCredentials),
        totalIssuers: parseInt(h.network.totalIssuers)
      });
    } catch (d) {
      const h = d instanceof Error ? d.message : "Unknown error";
      o(h);
    } finally {
      v(!1);
    }
  }, [t.apiEndpoint]), N = V(async () => {
    if (!t.apiEndpoint) {
      o("API endpoint not configured");
      return;
    }
    v(!0), o(null);
    try {
      const d = await fetch(`${t.apiEndpoint}/api/network/issuers`);
      if (!d.ok)
        throw new Error("Failed to fetch issuers");
      const h = await d.json();
      h.success && h.issuers && s(
        h.issuers.map((S) => ({
          authority: new Y(S.authority),
          name: S.name,
          uri: S.uri,
          isActive: S.isActive,
          canIssueKyc: S.canIssueKyc,
          canIssueAccredited: S.canIssueAccredited,
          credentialsIssued: parseInt(S.credentialsIssued),
          activeCredentials: parseInt(S.activeCredentials),
          revokedCredentials: parseInt(S.revokedCredentials),
          bump: 0
        }))
      );
    } catch (d) {
      const h = d instanceof Error ? d.message : "Unknown error";
      o(h);
    } finally {
      v(!1);
    }
  }, [t.apiEndpoint]), E = V(async () => {
    if (!r.publicKey || !t.apiEndpoint)
      return b(!1), !1;
    try {
      const d = await fetch(
        `${t.apiEndpoint}/api/network/admin/check/${r.publicKey.toBase58()}`
      );
      if (d.ok) {
        const h = await d.json();
        return b(h.isAdmin), h.isAdmin;
      }
      return b(!1), !1;
    } catch {
      return b(!1), !1;
    }
  }, [r.publicKey, t.apiEndpoint]), B = V(
    async (d) => {
      if (!t.apiEndpoint)
        return { success: !1, error: "API endpoint not configured" };
      if (!r.publicKey)
        return { success: !1, error: "Wallet not connected" };
      try {
        const h = await fetch(`${t.apiEndpoint}/api/network/set-active`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Wallet-Address": r.publicKey.toBase58()
          },
          body: JSON.stringify({ isActive: d })
        }), S = await h.json();
        return h.ok ? (await k(), { success: !0, signature: S.signature }) : { success: !1, error: S.error || "Failed to update network status" };
      } catch (h) {
        return { success: !1, error: h instanceof Error ? h.message : "Unknown error" };
      }
    },
    [r.publicKey, t.apiEndpoint, k]
  ), P = V(
    async (d, h) => {
      if (!t.apiEndpoint)
        return { success: !1, error: "API endpoint not configured" };
      if (!r.publicKey)
        return { success: !1, error: "Wallet not connected" };
      try {
        const S = await fetch(
          `${t.apiEndpoint}/api/network/issuers/${d}/set-active`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Wallet-Address": r.publicKey.toBase58()
            },
            body: JSON.stringify({ isActive: h })
          }
        ), U = await S.json();
        return S.ok ? (await N(), { success: !0, signature: U.signature }) : { success: !1, error: U.error || "Failed to update issuer status" };
      } catch (S) {
        return { success: !1, error: S instanceof Error ? S.message : "Unknown error" };
      }
    },
    [r.publicKey, t.apiEndpoint, N]
  ), x = V(
    async (d) => {
      if (!t.apiEndpoint)
        return { success: !1, error: "API endpoint not configured" };
      if (!r.publicKey)
        return { success: !1, error: "Wallet not connected" };
      try {
        const h = await fetch(
          `${t.apiEndpoint}/api/network/credentials/${d}/close`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Wallet-Address": r.publicKey.toBase58()
            }
          }
        ), S = await h.json();
        return h.ok ? { success: !0, signature: S.signature } : { success: !1, error: S.error || "Failed to close credential" };
      } catch (h) {
        return { success: !1, error: h instanceof Error ? h.message : "Unknown error" };
      }
    },
    [r.publicKey, t.apiEndpoint]
  );
  return {
    networkStatus: a,
    issuers: c,
    loading: y,
    error: _,
    isAdmin: w,
    fetchNetworkStatus: k,
    fetchIssuers: N,
    setNetworkActive: B,
    setIssuerActive: P,
    closeCredential: x,
    checkIsAdmin: E
  };
}
function wt(t, r, a = {}) {
  const {
    requiredType: n,
    programId: c = ae,
    autoVerify: s = !0,
    refreshInterval: y = 0
  } = a, [v, _] = A(!1), [o, w] = A(null), [b, k] = A(null), N = V(async () => {
    if (!t || !r) {
      const d = {
        isValid: !1,
        exists: !1,
        credential: null,
        error: "No connection or wallet provided"
      };
      return w(d), d;
    }
    _(!0), k(null);
    try {
      const d = await Ee(
        t,
        r,
        n,
        c
      );
      return w(d), d.error && k(d.error), d;
    } catch (d) {
      const h = d instanceof Error ? d.message : "Verification failed";
      k(h);
      const S = {
        isValid: !1,
        exists: !1,
        credential: null,
        error: h
      };
      return w(S), S;
    } finally {
      _(!1);
    }
  }, [t, r, n, c]), E = V(() => {
    w(null), k(null);
  }, []);
  ie(() => {
    s && t && r ? N() : r || E();
  }, [s, t, r, N, E]), ie(() => {
    if (y > 0 && t && r) {
      const d = setInterval(() => {
        N();
      }, y);
      return () => clearInterval(d);
    }
  }, [y, t, r, N]);
  const B = (o == null ? void 0 : o.credential) ?? null, P = Ze(B), x = Si(B);
  return {
    isValid: (o == null ? void 0 : o.isValid) ?? !1,
    exists: (o == null ? void 0 : o.exists) ?? !1,
    isLoading: v,
    error: b,
    credential: B,
    result: o,
    daysUntilExpiry: P,
    expiringSoon: x,
    verify: N,
    clear: E
  };
}
function kt(t, r, a = {}) {
  const { requiredType: n, programId: c = ae } = a, [s, y] = A(!1), [v, _] = A(/* @__PURE__ */ new Map()), o = V(async () => {
    if (!t || r.length === 0)
      return /* @__PURE__ */ new Map();
    y(!0);
    try {
      const k = r.map(async (B) => {
        const P = typeof B == "string" ? B : B.toBase58(), x = await Ee(t, B, n, c);
        return { address: P, result: x };
      }), N = await Promise.all(k), E = /* @__PURE__ */ new Map();
      for (const { address: B, result: P } of N)
        E.set(B, P);
      return _(E), E;
    } finally {
      y(!1);
    }
  }, [t, r, n, c]), w = V(
    (k) => {
      const N = typeof k == "string" ? k : k.toBase58();
      return v.get(N);
    },
    [v]
  ), b = V(
    (k) => {
      var N;
      return ((N = w(k)) == null ? void 0 : N.isValid) ?? !1;
    },
    [w]
  );
  return ie(() => {
    t && r.length > 0 && o();
  }, [t, r.length]), {
    results: v,
    isLoading: s,
    verifyAll: o,
    getResult: w,
    isWalletValid: b
  };
}
function Hi(t, r = "devnet") {
  const a = typeof t == "string" ? t : t.toBase58();
  return `did:sol:${r}:${a}`;
}
function Qi(t) {
  const r = t.match(/^did:sol:(localnet|devnet|mainnet-beta):([A-HJ-NP-Za-km-z1-9]+)$/);
  return r ? {
    network: r[1],
    publicKey: r[2]
  } : null;
}
function xt(t) {
  return Qi(t) !== null;
}
function Mt(t, r = "devnet") {
  const a = typeof t == "string" ? t : t.toBase58(), n = Hi(a, r);
  return {
    "@context": [
      "https://www.w3.org/ns/did/v1",
      "https://w3id.org/security/suites/ed25519-2020/v1"
    ],
    id: n,
    verificationMethod: [
      {
        id: `${n}#key-1`,
        type: "Ed25519VerificationKey2020",
        controller: n,
        publicKeyMultibase: `z${a}`
        // Base58 with multibase prefix
      }
    ],
    authentication: [`${n}#key-1`],
    assertionMethod: [`${n}#key-1`]
  };
}
function St(t) {
  const {
    credentialId: r,
    issuerDid: a,
    issuerName: n,
    holderDid: c,
    credentialType: s,
    issuanceDate: y,
    expirationDate: v,
    claims: _ = {},
    proof: o
  } = t, b = {
    "@context": [
      "https://www.w3.org/2018/credentials/v1",
      "https://credential-id.io/contexts/v1"
    ],
    id: r,
    type: ["VerifiableCredential", {
      kycBasic: "KYCBasicCredential",
      kycFull: "KYCFullCredential",
      accreditedInvestor: "AccreditedInvestorCredential",
      qualifiedPurchaser: "QualifiedPurchaserCredential",
      brazilianCpf: "BrazilianCPFCredential",
      brazilianCnpj: "BrazilianCNPJCredential"
    }[s] || "KYCCredential"],
    issuer: n ? { id: a, name: n } : a,
    issuanceDate: y.toISOString(),
    credentialSubject: {
      id: c,
      credentialType: s,
      ..._
    },
    credentialStatus: {
      id: `${r}#status`,
      type: "SolanaCredentialStatus2024",
      statusPurpose: "revocation"
    }
  };
  return v && (b.expirationDate = v.toISOString()), o && (b.proof = o), b;
}
function At(t) {
  return {
    type: "Ed25519Signature2020",
    created: (t.created || /* @__PURE__ */ new Date()).toISOString(),
    verificationMethod: `${t.issuerDid}#key-1`,
    proofPurpose: "assertionMethod",
    proofValue: t.signatureBase58
  };
}
function Bt(t, r, a) {
  return `did:sol:${a}:${t}:credential:${r.slice(0, 8)}`;
}
export {
  ae as CREDENTIAL_PROGRAM_ID,
  mt as CredentialBadge,
  vt as CredentialButton,
  Ui as CredentialCard,
  yt as CredentialDashboard,
  bt as CredentialDetails,
  Wi as CredentialGate,
  gt as CredentialList,
  pt as CredentialModal,
  ut as CredentialProvider,
  C as CredentialStatus,
  f as CredentialType,
  Ei as FacialCapture,
  At as createCredentialProof,
  Hi as createDID,
  Mt as createDIDDocument,
  ot as createDIDFromPublicKey,
  Ae as createSolanaDID,
  St as createVerifiableCredential,
  Se as fetchCredentialOnChain,
  Bt as generateCredentialId,
  Ci as getCredentialPda,
  Ze as getDaysUntilExpiry,
  ct as getIssuerPda,
  nt as getNetworkPda,
  lt as hasValidCredential,
  dt as isCredentialTypeMatch,
  st as isCredentialValid,
  Si as isExpiringSoon,
  xt as isValidDID,
  Qi as parseDID,
  ht as parseDIDString,
  at as parseSolanaDID,
  le as useCredential,
  _t as useCredentialStatus,
  kt as useMultiWalletVerification,
  Ct as useNetworkAdmin,
  Nt as useRequireCredential,
  wt as useVerifyCredential,
  Ee as verifyWalletCredential,
  ft as withCredentialRequired
};
//# sourceMappingURL=index.js.map
