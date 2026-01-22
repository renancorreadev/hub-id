use anchor_lang::prelude::*;
use crate::state::{UserCredential, CredentialStatus};
use crate::error::CredentialError;
use crate::events::CredentialVerified;

/// Verify a credential - used by Transfer Hook
/// This instruction is called to verify that a holder has valid credentials
#[derive(Accounts)]
pub struct VerifyCredential<'info> {
    /// The wallet whose credential is being verified
    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
    )]
    pub credential: Account<'info, UserCredential>,
}

pub fn verify_credential(ctx: Context<VerifyCredential>) -> Result<()> {
    let credential = &mut ctx.accounts.credential;
    let clock = Clock::get()?;

    let mut is_valid = true;
    let mut reason = String::new();

    // Check if credential is active
    if credential.status != CredentialStatus::Active {
        is_valid = false;
        reason = format!("Credential status is {:?}", credential.status);
    }

    // Check expiry
    if is_valid && credential.expires_at > 0 && clock.unix_timestamp > credential.expires_at {
        is_valid = false;
        reason = "Credential has expired".to_string();
    }

    // Update last verified timestamp
    credential.last_verified_at = clock.unix_timestamp;

    // Emit verification event
    emit!(CredentialVerified {
        holder: ctx.accounts.holder.key(),
        credential_pda: credential.key(),
        is_valid,
        reason: reason.clone(),
        timestamp: clock.unix_timestamp,
    });

    // Return error if not valid
    if !is_valid {
        if credential.expires_at > 0 && clock.unix_timestamp > credential.expires_at {
            return Err(CredentialError::CredentialExpired.into());
        }
        return Err(CredentialError::CredentialNotActive.into());
    }

    msg!(
        "Credential verified: holder={}, valid={}",
        credential.holder,
        is_valid
    );

    Ok(())
}

/// Helper function for CPI calls from other programs (like Transfer Hook)
/// Returns true if credential is valid, false otherwise
pub fn is_credential_valid(credential: &UserCredential, current_timestamp: i64) -> bool {
    credential.is_valid(current_timestamp)
}
