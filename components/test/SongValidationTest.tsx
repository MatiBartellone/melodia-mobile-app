import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { isSongBlocked, getSongBlockReason, isUserAllowedInRegion } from '@/utils/songValidation';

// Test component to verify song blocking logic
export default function SongValidationTest() {
  // Test songs with different states and regions
  const testSongs = [
    {
      id: '1',
      title: 'Song Global Published',
      state: 'Publicado',
      regions: ['GLOBAL'],
    },
    {
      id: '2', 
      title: 'Song Draft',
      state: 'Borrador',
      regions: ['GLOBAL'],
    },
    {
      id: '3',
      title: 'Song AR Only',
      state: 'Publicado',
      regions: ['AR'],
    },
    {
      id: '4',
      title: 'Song US Only', 
      state: 'Publicado',
      regions: ['US'],
    },
    {
      id: '5',
      title: 'Song AMER Continent',
      state: 'Publicado', 
      regions: ['AMER'],
    },
    {
      id: '6',
      title: 'Song Admin Blocked',
      state: 'Bloqueado-admin',
      regions: ['GLOBAL'],
    }
  ] as any[];

  const testCountries = ['AR', 'US', 'GB', 'BR'];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Song Validation Test</Text>
      
      {testCountries.map(country => (
        <View key={country} style={styles.countrySection}>
          <Text style={styles.countryTitle}>User Country: {country}</Text>
          
          {testSongs.map(song => {
            const isBlocked = isSongBlocked(song, country);
            const reason = getSongBlockReason(song, country);
            
            return (
              <View key={song.id} style={styles.songTest}>
                <Text style={[styles.songTitle, isBlocked && styles.blocked]}>
                  {song.title}
                </Text>
                <Text style={styles.details}>
                  State: {song.state} | Regions: {song.regions?.join(', ')}
                </Text>
                <Text style={[styles.status, isBlocked ? styles.blockedStatus : styles.allowedStatus]}>
                  {isBlocked ? `BLOCKED: ${reason}` : 'ALLOWED'}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
      
      <View style={styles.regionTests}>
        <Text style={styles.subtitle}>Region Validation Tests</Text>
        
        {[
          { user: 'AR', content: ['GLOBAL'], expected: true },
          { user: 'AR', content: ['AMER'], expected: true },
          { user: 'AR', content: ['AR'], expected: true },
          { user: 'AR', content: ['US'], expected: false },
          { user: 'AR', content: ['EMEA'], expected: false },
          { user: 'US', content: ['AMER'], expected: true },
          { user: 'GB', content: ['EMEA'], expected: true },
          { user: 'GB', content: ['AMER'], expected: false },
        ].map((test, index) => {
          const result = isUserAllowedInRegion(test.user, test.content);
          const isCorrect = result === test.expected;
          
          return (
            <View key={index} style={styles.regionTest}>
              <Text style={styles.testDescription}>
                User {test.user} → Content {test.content.join(', ')}
              </Text>
              <Text style={[styles.testResult, isCorrect ? styles.correct : styles.incorrect]}>
                {result ? 'ALLOWED' : 'BLOCKED'} {isCorrect ? '✓' : '✗'}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#121212',
    flex: 1,
  },
  title: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 16,
  },
  countrySection: {
    marginBottom: 24,
    padding: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
  },
  countryTitle: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 12,
  },
  songTest: {
    marginBottom: 8,
    padding: 8,
    backgroundColor: '#2a2a2a',
    borderRadius: 4,
  },
  songTitle: {
    fontSize: 14,
    color: '#fff',
    fontWeight: 'bold',
  },
  blocked: {
    color: '#888',
  },
  details: {
    fontSize: 12,
    color: '#aaa',
    marginTop: 2,
  },
  status: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 4,
  },
  blockedStatus: {
    color: '#ff4444',
  },
  allowedStatus: {
    color: '#44ff44',
  },
  regionTests: {
    marginTop: 24,
    padding: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
  },
  regionTest: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    padding: 8,
    backgroundColor: '#2a2a2a',
    borderRadius: 4,
  },
  testDescription: {
    fontSize: 12,
    color: '#fff',
    flex: 1,
  },
  testResult: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  correct: {
    color: '#44ff44',
  },
  incorrect: {
    color: '#ff4444',
  },
});