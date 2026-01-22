use anchor_lang::prelude::*;
use crate::state::CredentialNetwork;
use crate::error::CredentialError;
use crate::events::NetworkStatusChanged;

#[derive(Accounts)]
pub struct SetNetworkActive<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,
}

pub fn set_network_active(ctx: Context<SetNetworkActive>, is_active: bool) -> Result<()> {
    let network = &mut ctx.accounts.network;

    require!(
        network.is_active != is_active,
        CredentialError::NetworkAlreadyInState
    );

    let previous_status = network.is_active;
    network.is_active = is_active;

    let clock = Clock::get()?;

    emit!(NetworkStatusChanged {
        admin: ctx.accounts.admin.key(),
        previous_status,
        new_status: is_active,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Network status changed: {} -> {}",
        previous_status,
        is_active
    );

    Ok(())
}
