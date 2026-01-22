use anchor_lang::prelude::*;
use crate::state::{CredentialNetwork, CredentialIssuer, UserCredential, CredentialStatus};
use crate::error::CredentialError;
use crate::events::{CredentialRevoked, CredentialStatusChanged};

#[derive(Accounts)]
pub struct RevokeCredential<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
    )]
    pub network: Account<'info, CredentialNetwork>,

    /// The issuer account - required only when issuer is revoking
    /// When admin revokes, this should be the issuer who issued the credential
    #[account(
        mut,
        seeds = [CredentialIssuer::SEED, credential.issuer.as_ref()],
        bump = issuer.bump,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    /// The wallet whose credential is being revoked
    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        constraint = credential.status == CredentialStatus::Active @ CredentialError::CredentialNotActive,
    )]
    pub credential: Account<'info, UserCredential>,
}

pub fn revoke_credential(
    ctx: Context<RevokeCredential>,
    reason: String,
) -> Result<()> {
    require!(reason.len() <= 200, CredentialError::ReasonTooLong);

    let clock = Clock::get()?;
    let credential = &mut ctx.accounts.credential;
    let issuer = &mut ctx.accounts.issuer;
    let network = &mut ctx.accounts.network;

    // Only the original issuer or network admin can revoke
    let is_issuer = credential.issuer == ctx.accounts.authority.key();
    let is_admin = network.admin == ctx.accounts.authority.key();

    require!(
        is_issuer || is_admin,
        CredentialError::UnauthorizedIssuer
    );

    // Store previous status for event
    let previous_status = credential.status.clone() as u8;

    // Update credential
    credential.status = CredentialStatus::Revoked;
    credential.revocation_reason = reason.clone();

    // Update issuer stats (always update since we now derive from credential.issuer)
    issuer.active_credentials = issuer.active_credentials.saturating_sub(1);
    issuer.revoked_credentials += 1;

    // Update network stats
    network.active_credentials = network.active_credentials.saturating_sub(1);

    // Emit revocation event
    emit!(CredentialRevoked {
        holder: ctx.accounts.holder.key(),
        credential_pda: credential.key(),
        revoked_by: ctx.accounts.authority.key(),
        reason: reason.clone(),
        timestamp: clock.unix_timestamp,
    });

    // Emit status change event
    emit!(CredentialStatusChanged {
        holder: ctx.accounts.holder.key(),
        credential_pda: credential.key(),
        previous_status,
        new_status: CredentialStatus::Revoked as u8,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Credential revoked: holder={}, by={}, reason={}",
        credential.holder,
        ctx.accounts.authority.key(),
        reason
    );

    Ok(())
}
