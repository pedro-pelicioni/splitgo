import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import { Keypair } from '@stellar/stellar-sdk';

class AuthService {
  constructor() {
    this.isAuthenticated = false;
    this.userCredentials = null;
    this.stellarKeypair = null;
  }

  /**
   * Register a new passkey and generate Stellar account (Real WebAuthn)
   */
  async registerPasskey(username) {
    try {
      console.log('🔐 Starting WebAuthn passkey registration...');

      // Check WebAuthn support
      if (!this.isPasskeySupported()) {
        throw new Error('WebAuthn not supported on this device');
      }

      // Generate challenge and user info
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userId = crypto.getRandomValues(new Uint8Array(32));
      
      // WebAuthn registration options
      const createCredentialOptions = {
        publicKey: {
          rp: {
            name: 'SplitGo',
            id: window.location.hostname,
          },
          user: {
            id: userId,
            name: username,
            displayName: username
          },
          challenge: challenge,
          pubKeyCredParams: [
            { alg: -7, type: 'public-key' }, // ES256
            { alg: -257, type: 'public-key' } // RS256
          ],
          timeout: 60000,
          attestation: 'none',
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
            requireResidentKey: false,
          },
        },
      };

      // Create WebAuthn credential
      const credential = await navigator.credentials.create(createCredentialOptions);
      
      if (credential) {
        console.log('✅ Passkey created successfully');
        
        // ALWAYS generate COMPLETELY NEW Stellar keypair
        const stellarKeypair = Keypair.random();
        console.log('🆕 Creating BRAND NEW Stellar account:', stellarKeypair.publicKey());
        
        // Fund the BRAND NEW account with friendbot
        await this.fundStellarAccount(stellarKeypair.publicKey());
        
        // Store credentials
        const credentialData = {
          id: credential.id,
          rawId: this.bufferToBase64URLString(credential.rawId),
          username: username,
          stellarPublicKey: stellarKeypair.publicKey(),
          stellarSecretKey: stellarKeypair.secret(),
          createdAt: new Date().toISOString()
        };
        
        this.storeCredentials(credentialData);
        this.userCredentials = credentialData;
        this.stellarKeypair = stellarKeypair;
        this.isAuthenticated = true;
        
        console.log('🌟 NEW Stellar account created and funded:', stellarKeypair.publicKey());
        
        return {
          success: true,
          stellarPublicKey: stellarKeypair.publicKey(),
          stellarSecretKey: stellarKeypair.secret()
        };
      }
      
      throw new Error('Failed to create passkey');
      
    } catch (error) {
      console.error('❌ Passkey registration failed:', error);
      throw error;
    }
  }

  /**
   * Authenticate with existing passkey (Real WebAuthn)
   */
  async authenticatePasskey() {
    try {
      console.log('🔐 Starting WebAuthn authentication...');

      // Check WebAuthn support
      if (!this.isPasskeySupported()) {
        throw new Error('WebAuthn not supported on this device');
      }

      const challenge = crypto.getRandomValues(new Uint8Array(32));
      
      const getCredentialOptions = {
        publicKey: {
          challenge: challenge,
          timeout: 60000,
          userVerification: 'required',
        },
      };

      // Get WebAuthn credential
      const credential = await navigator.credentials.get(getCredentialOptions);
      
      if (credential) {
        // Load stored credentials using the credential ID
        const storedCredentials = this.getStoredCredentials(credential.id);
        
        if (storedCredentials) {
          this.userCredentials = storedCredentials;
          this.stellarKeypair = Keypair.fromSecret(storedCredentials.stellarSecretKey);
          this.isAuthenticated = true;
          
          console.log('✅ WebAuthn authentication successful');
          console.log('🌟 Stellar account loaded:', this.stellarKeypair.publicKey());
          
          return {
            success: true,
            stellarPublicKey: this.stellarKeypair.publicKey()
          };
        }
        
        throw new Error('Stored credentials not found for this passkey');
      }
      
      throw new Error('WebAuthn authentication failed');
      
    } catch (error) {
      console.error('❌ Authentication failed:', error);
      throw error;
    }
  }

  /**
   * Fund NEW Stellar account using friendbot (ALWAYS FRESH)
   */
  async fundStellarAccount(publicKey) {
    try {
      console.log(`💰 Funding BRAND NEW Stellar account: ${publicKey}`);
      
      // Multiple attempts to ensure funding
      let funded = false;
      let attempts = 0;
      const maxAttempts = 3;
      
      while (!funded && attempts < maxAttempts) {
        attempts++;
        console.log(`💰 Funding attempt ${attempts}/${maxAttempts}...`);
        
        try {
          const response = await fetch(`https://friendbot.stellar.org?addr=${publicKey}`, {
            method: 'GET',
            headers: {
              'User-Agent': 'SplitGo-Demo/1.0'
            }
          });
          
          if (response.ok) {
            const data = await response.text();
            console.log(`✅ NEW account funded with 10,000 XLM on attempt ${attempts}`);
            console.log(`📊 Response: ${data.substring(0, 100)}...`);
            funded = true;
          } else {
            console.warn(`⚠️ Funding attempt ${attempts} failed with status: ${response.status}`);
            if (attempts < maxAttempts) {
              await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s between attempts
            }
          }
        } catch (fetchError) {
          console.warn(`⚠️ Funding attempt ${attempts} error:`, fetchError.message);
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
      }
      
      if (!funded) {
        throw new Error('Failed to fund account after multiple attempts');
      }
      
      // Wait a moment for funding to settle
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      console.log('✅ Account funding completed and settled');
      
    } catch (error) {
      console.error('❌ Critical error funding account:', error.message);
      throw error;
    }
  }

  /**
   * Check if passkeys are supported
   */
  isPasskeySupported() {
    return window.PublicKeyCredential && 
           typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function';
  }

  /**
   * Check if user has existing credentials
   */
  hasStoredCredentials() {
    const credentials = localStorage.getItem('splitgo_credentials');
    return credentials !== null;
  }

  /**
   * Get user's Stellar keypair
   */
  getStellarKeypair() {
    return this.stellarKeypair;
  }

  /**
   * Get user credentials
   */
  getUserCredentials() {
    return this.userCredentials;
  }

  /**
   * Sign out
   */
  signOut() {
    this.isAuthenticated = false;
    this.userCredentials = null;
    this.stellarKeypair = null;
    localStorage.removeItem('splitgo_current_user');
  }

  /**
   * Clear all stored data (for development)
   */
  clearAllData() {
    localStorage.clear();
    this.signOut();
  }

  // Helper methods
  generateChallenge() {
    return new Uint8Array(32).map(() => Math.floor(Math.random() * 256));
  }

  stringToBuffer(str) {
    return new TextEncoder().encode(str);
  }

  bufferToBase64URLString(buffer) {
    const bytes = new Uint8Array(buffer);
    let str = '';
    for (const charCode of bytes) {
      str += String.fromCharCode(charCode);
    }
    const base64String = btoa(str);
    return base64String.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

  base64URLStringToBuffer(base64URLString) {
    // Ensure base64URLString is a string
    if (typeof base64URLString !== 'string') {
      base64URLString = String(base64URLString);
    }
    
    const base64 = base64URLString.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '=');
    const binary = atob(padded);
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return buffer;
  }

  storeCredentials(credentials) {
    const key = `splitgo_cred_${credentials.id}`;
    localStorage.setItem(key, JSON.stringify(credentials));
    localStorage.setItem('splitgo_current_user', credentials.id);
  }

  getStoredCredentials(credentialId) {
    const key = `splitgo_cred_${credentialId}`;
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : null;
  }

  getCurrentUserCredentials() {
    const currentUserId = localStorage.getItem('splitgo_current_user');
    if (currentUserId) {
      return this.getStoredCredentials(currentUserId);
    }
    return null;
  }

  /**
   * Auto-login disabled - Always create fresh accounts
   */
  async autoLogin() {
    // Always start fresh - clear any existing data
    this.clearAllData();
    console.log('🆕 Fresh start mode: New account will be created');
    return false;
  }
}

export default new AuthService();
