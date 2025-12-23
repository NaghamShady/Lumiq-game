/**
 * Quick test to verify Firebase is working
 * Run this in browser console: window.testFirebase()
 */

import { db } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export async function testFirebase() {
  try {
    console.log('🧪 Testing Firebase connection...');
    
    // Test saving to gameEvents
    await addDoc(collection(db, 'gameEvents'), {
      eventType: 'test',
      levelId: 999,
      levelName: 'Test Level',
      playerId: 'test-player',
      playerName: 'Test User',
      sessionId: 'test-session',
      timestamp: serverTimestamp(),
      message: 'This is a test event',
    });
    
    console.log('✅ Test event saved to gameEvents collection!');
    console.log('👉 Refresh Firebase Console to see the new collection');
    
    return true;
  } catch (error) {
    console.error('❌ Firebase test failed:', error);
    return false;
  }
}

// Make it available globally for easy testing
if (typeof window !== 'undefined') {
  (window as any).testFirebase = testFirebase;
}

