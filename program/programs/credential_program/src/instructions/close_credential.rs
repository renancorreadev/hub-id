use anchor_lang::prelude::*;
use crate::state::{CredentialNetwork, UserCredential, CredentialStatus};
use crate::error::CredentialError;
use crate::events::CredentialClosed;

#[derive(Accounts)]
pub struct CloseCredential<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
    )]
    pub network: Account<'info, CredentialNetwork>,

    /// CHECK: This is the credential holder
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        close = authority,
    )]
    pub credential: Account<'info, UserCredential>,
}

pub fn close_credential(ctx: Context<CloseCredential>) -> Result<()> {
    let credential = &ctx.accounts.credential;
    let network = &ctx.accounts.network;
    let authority = ctx.accounts.authority.key();

    // Only holder or admin can close
    let is_holder = authority == credential.holder;
    let is_admin = authority == network.admin;

    require!(
        is_holder || is_admin,
        CredentialError::UnauthorizedAdmin
    );

    // Can only close revoked or expired credentials
    let clock = Clock::get()?;
    let is_revoked = credential.status == CredentialStatus::Revoked;
    let is_expired = credential.is_expired(clock.unix_timestamp);

    require!(
        is_revoked || is_expired,
        CredentialError::CredentialStillActive
    );

    let rent_reclaimed = ctx.accounts.credential.to_account_info().lamports();

    emit!(CredentialClosed {
        holder: credential.holder,
        credential_pda: ctx.accounts.credential.key(),
        rent_reclaimed,
        closed_by: authority,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Credential closed: holder={}, rent_reclaimed={}",
        credential.holder,
        rent_reclaimed
    );

    Ok(())
}
