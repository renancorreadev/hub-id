use anchor_lang::prelude::*;
use crate::state::{CredentialIssuer, UserCredential, CredentialStatus};
use crate::error::CredentialError;
use crate::events::CredentialRefreshed;

#[derive(Accounts)]
pub struct RefreshCredential<'info> {
    #[account(mut)]
    pub issuer_authority: Signer<'info>,

    #[account(
        seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
        bump = issuer.bump,
        constraint = issuer.is_active @ CredentialError::IssuerNotActive,
        constraint = issuer.authority == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    /// The wallet whose credential is being refreshed
    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        constraint = credential.issuer == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub credential: Account<'info, UserCredential>,
}

pub fn refresh_credential(
    ctx: Context<RefreshCredential>,
    new_expiry_timestamp: i64,
) -> Result<()> {
    let clock = Clock::get()?;
    let credential = &mut ctx.accounts.credential;

    // Validate new expiry (must be in future or 0)
    require!(
        new_expiry_timestamp == 0 || new_expiry_timestamp > clock.unix_timestamp,
        CredentialError::InvalidExpiry
    );

    // Can only refresh Active or Expired credentials (not Revoked)
    require!(
        credential.status == CredentialStatus::Active ||
        credential.status == CredentialStatus::Expired,
        CredentialError::CredentialRevoked
    );

    // Store previous expiry for event
    let previous_expiry = credential.expires_at;

    // Update credential
    credential.status = CredentialStatus::Active;
    credential.expires_at = new_expiry_timestamp;
    credential.last_verified_at = clock.unix_timestamp;

    // Emit refresh event
    emit!(CredentialRefreshed {
        holder: ctx.accounts.holder.key(),
        credential_pda: credential.key(),
        refreshed_by: ctx.accounts.issuer_authority.key(),
        previous_expiry,
        new_expiry: new_expiry_timestamp,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Credential refreshed: holder={}, new_expiry={}",
        credential.holder,
        new_expiry_timestamp
    );

    Ok(())
}
