use anchor_lang::prelude::*;
use crate::state::{CredentialNetwork, CredentialIssuer};
use crate::error::CredentialError;
use crate::events::IssuerStatusChanged;

#[derive(Accounts)]
#[instruction(issuer_authority: Pubkey)]
pub struct SetIssuerActive<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,

    #[account(
        mut,
        seeds = [CredentialIssuer::SEED, issuer_authority.as_ref()],
        bump = issuer.bump,
    )]
    pub issuer: Account<'info, CredentialIssuer>,
}

pub fn set_issuer_active(
    ctx: Context<SetIssuerActive>,
    _issuer_authority: Pubkey,
    is_active: bool,
) -> Result<()> {
    let issuer = &mut ctx.accounts.issuer;

    require!(
        issuer.is_active != is_active,
        CredentialError::IssuerAlreadyInState
    );

    let previous_status = issuer.is_active;
    issuer.is_active = is_active;

    let clock = Clock::get()?;

    emit!(IssuerStatusChanged {
        authority: issuer.authority,
        previous_status,
        new_status: is_active,
        changed_by: ctx.accounts.admin.key(),
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Issuer {} status changed: {} -> {}",
        issuer.authority,
        previous_status,
        is_active
    );

    Ok(())
}
