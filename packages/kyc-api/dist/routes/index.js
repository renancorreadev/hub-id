"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const credential_js_1 = __importDefault(require("./credential.js"));
const kyc_js_1 = __importDefault(require("./kyc.js"));
const auth_js_1 = __importDefault(require("./auth.js"));
const admin_js_1 = __importDefault(require("./admin.js"));
const ipfs_js_1 = __importDefault(require("./ipfs.js"));
const did_js_1 = __importDefault(require("./did.js"));
const networkAdmin_js_1 = __importDefault(require("./networkAdmin.js"));
const router = (0, express_1.Router)();
router.use('/credentials', credential_js_1.default);
router.use('/kyc', kyc_js_1.default);
router.use('/auth', auth_js_1.default);
router.use('/admin', admin_js_1.default);
router.use('/ipfs', ipfs_js_1.default);
router.use('/did', did_js_1.default);
router.use('/network', networkAdmin_js_1.default);
exports.default = router;
//# sourceMappingURL=index.js.map