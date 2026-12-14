import {
  INDIA_COUNTRY,
  INDIAN_STATES_AND_UTS,
  OFFICIAL_REGULATORY_AND_DATA_SOURCES,
} from './reference-data';

describe('Indian Education Reference Seed Data', () => {
  it('contains India and exactly 28 states and 8 union territories (36 total)', () => {
    expect(INDIA_COUNTRY.iso2).toBe('IN');
    expect(INDIA_COUNTRY.iso3).toBe('IND');

    const states = INDIAN_STATES_AND_UTS.filter((s) => !s.isUnionTerritory);
    const uts = INDIAN_STATES_AND_UTS.filter((s) => s.isUnionTerritory);

    expect(states).toHaveLength(28);
    expect(uts).toHaveLength(8);
    expect(INDIAN_STATES_AND_UTS).toHaveLength(36);

    const codes = new Set(INDIAN_STATES_AND_UTS.map((s) => s.code));
    const names = new Set(INDIAN_STATES_AND_UTS.map((s) => s.name));
    expect(codes.size).toBe(36);
    expect(names.size).toBe(36);
  });

  it('registers official data sources with valid HTTPS URLs and unique codes', () => {
    const codes = new Set(
      OFFICIAL_REGULATORY_AND_DATA_SOURCES.map((source) => source.code),
    );
    expect(codes.size).toBe(OFFICIAL_REGULATORY_AND_DATA_SOURCES.length);

    for (const source of OFFICIAL_REGULATORY_AND_DATA_SOURCES) {
      expect(source.url.startsWith('https://')).toBe(true);
      expect(source.domain.length).toBeGreaterThan(3);
    }
  });
});
