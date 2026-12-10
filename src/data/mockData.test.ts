import { describe, expect, it } from 'vitest';
import { LEAGUES, MOCK_CLUBS, leaguesForClubLeagueIds } from './mockData';

describe('mock league availability', () => {
  it('lists only leagues with club data', () => {
    const clubLeagueIds = new Set(MOCK_CLUBS.map((club) => club.leagueId));

    expect(LEAGUES.length).toBe(clubLeagueIds.size);
    expect(LEAGUES.every((league) => clubLeagueIds.has(league.id))).toBe(true);
    expect(LEAGUES.some((league) => league.id === 'wsl')).toBe(true);
    expect(MOCK_CLUBS.some((club) => club.leagueId === 'wsl')).toBe(true);
    expect(LEAGUES.some((league) => league.id === 'liga-f')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'liga-f')).toHaveLength(16);
    expect(LEAGUES.some((league) => league.id === 'premiere-ligue')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'premiere-ligue')).toHaveLength(12);
    expect(LEAGUES.some((league) => league.id === 'liga-mx-femenil')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'liga-mx-femenil')).toHaveLength(18);
    expect(LEAGUES.some((league) => league.id === 'brasil')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'brasil')).toHaveLength(20);
    expect(LEAGUES.some((league) => league.id === 'a-league-women')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'a-league-women')).toHaveLength(11);
  });

  it('makes seeded WSL clubs selectable', () => {
    const availableLeagues = leaguesForClubLeagueIds(['nwsl', 'damallsvenskan', 'wsl']);
    expect(availableLeagues.map((league) => league.id)).toContain('wsl');
    expect(LEAGUES.map((league) => league.id)).toContain('wsl');
  });
});
