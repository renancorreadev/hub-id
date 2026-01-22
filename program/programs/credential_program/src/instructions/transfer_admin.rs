use anchor_lang::prelude::*;
use crate::state::CredentialNetwork;
use crate::error::CredentialError;
use crate::events::AdminTransferred;

#[derive(Accounts)]
pub struct TransferAdmin<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    /// CHECK: This is the new admin wallet
    pub new_admin: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,
}

pub fn transfer_admin(ctx: Context<TransferAdmin>) -> Result<()> {
    let network = &mut ctx.accounts.network;
    let previous_admin = network.admin;
    let new_admin = ctx.accounts.new_admin.key();

    require!(
        previous_admin != new_admin,
        CredentialError::SameAdmin
    );

    network.admin = new_admin;

    let clock = Clock::get()?;

    emit!(AdminTransferred {
        previous_admin,
        new_admin,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Admin transferred: {} -> {}",
        previous_admin,
        new_admin
    );

    Ok(())
}
