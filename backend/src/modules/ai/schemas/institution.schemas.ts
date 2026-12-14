import { Type, type Schema } from '@google/genai';

export const INSTITUTION_DETAIL_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    canonicalName: { type: Type.STRING },
    shortName: { type: Type.STRING, nullable: true },
    institutionCode: { type: Type.STRING, nullable: true },
    aisheCode: { type: Type.STRING, nullable: true },
    establishedYear: { type: Type.INTEGER, nullable: true },
    institutionType: { type: Type.STRING, nullable: true },
    ownership: { type: Type.STRING, nullable: true },
    autonomyStatus: { type: Type.STRING, nullable: true },
    description: { type: Type.STRING, nullable: true },
    officialWebsite: { type: Type.STRING, nullable: true },
    officialEmail: { type: Type.STRING, nullable: true },
    admissionEmail: { type: Type.STRING, nullable: true },
    officialPhone: { type: Type.STRING, nullable: true },
    stateName: { type: Type.STRING, nullable: true },
    districtName: { type: Type.STRING, nullable: true },
    cityName: { type: Type.STRING, nullable: true },
    fullAddress: { type: Type.STRING, nullable: true },
    pincode: { type: Type.STRING, nullable: true },
    affiliatedUniversity: { type: Type.STRING, nullable: true },
    recognizingAuthority: { type: Type.STRING, nullable: true },
    accreditationBody: { type: Type.STRING, nullable: true },
    accreditationGrade: { type: Type.STRING, nullable: true },
    accreditationValidTo: { type: Type.STRING, nullable: true },
    sourceUrl: { type: Type.STRING, nullable: true },
  },
  required: ['canonicalName'],
};

export const BULK_INSTITUTIONS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    institutions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          canonicalName: { type: Type.STRING },
          shortName: { type: Type.STRING, nullable: true },
          institutionCode: { type: Type.STRING, nullable: true },
          aisheCode: { type: Type.STRING, nullable: true },
          institutionType: { type: Type.STRING, nullable: true },
          ownership: { type: Type.STRING, nullable: true },
          stateName: { type: Type.STRING, nullable: true },
          districtName: { type: Type.STRING, nullable: true },
          affiliatedUniversity: { type: Type.STRING, nullable: true },
          officialWebsite: { type: Type.STRING, nullable: true },
          sourceAuthority: { type: Type.STRING, nullable: true },
          sourceUrl: { type: Type.STRING, nullable: true },
        },
        required: ['canonicalName'],
      },
    },
  },
  required: ['institutions'],
};

export const UNIVERSITY_LIST_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    universities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          shortName: { type: Type.STRING, nullable: true },
          universityCategory: { type: Type.STRING },
          aisheCode: { type: Type.STRING, nullable: true },
          ugcId: { type: Type.STRING, nullable: true },
          establishedYear: { type: Type.INTEGER, nullable: true },
          stateName: { type: Type.STRING, nullable: true },
          websiteUrl: { type: Type.STRING, nullable: true },
          sourceUrl: { type: Type.STRING, nullable: true },
        },
        required: ['name', 'universityCategory'],
      },
    },
  },
  required: ['universities'],
};

export const AFFILIATED_COLLEGES_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    colleges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          officialName: { type: Type.STRING },
          collegeCode: { type: Type.STRING, nullable: true },
          districtName: { type: Type.STRING, nullable: true },
          affiliationType: { type: Type.STRING, nullable: true },
          officialWebsite: { type: Type.STRING, nullable: true },
          sourceUrl: { type: Type.STRING, nullable: true },
        },
        required: ['officialName'],
      },
    },
  },
  required: ['colleges'],
};

export const BOARD_LIST_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    boards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          code: { type: Type.STRING },
          name: { type: Type.STRING },
          shortName: { type: Type.STRING, nullable: true },
          boardScope: { type: Type.STRING },
          stateName: { type: Type.STRING, nullable: true },
          websiteUrl: { type: Type.STRING, nullable: true },
          sourceUrl: { type: Type.STRING, nullable: true },
        },
        required: ['code', 'name', 'boardScope'],
      },
    },
  },
  required: ['boards'],
};

export const PROGRAMME_OFFERINGS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    programmes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          programmeName: { type: Type.STRING },
          programmeCode: { type: Type.STRING, nullable: true },
          educationLevel: { type: Type.STRING, nullable: true },
          stream: { type: Type.STRING, nullable: true },
          qualification: { type: Type.STRING, nullable: true },
          sanctionedIntake: { type: Type.INTEGER, nullable: true },
          sourceUrl: { type: Type.STRING, nullable: true },
        },
        required: ['programmeName'],
      },
    },
  },
  required: ['programmes'],
};
