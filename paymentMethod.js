const ALLOWED_VA = {
  CIMB: 'VIRTUAL_ACCOUNT_BANK_CIMB',
  BSI: 'VIRTUAL_ACCOUNT_BSI',
  BCA: 'VIRTUAL_ACCOUNT_BCA',
  BNC: 'VIRTUAL_ACCOUNT_BNC',
  BNI: 'VIRTUAL_ACCOUNT_BNI',
  MANDIRI: 'VIRTUAL_ACCOUNT_BANK_MANDIRI',
  BRI: 'VIRTUAL_ACCOUNT_BRI',
  BTN: 'VIRTUAL_ACCOUNT_BTN',
  PERMATA: 'VIRTUAL_ACCOUNT_BANK_PERMATA',
  DANAMON: 'VIRTUAL_ACCOUNT_BANK_DANAMON',
  SAHABAT_SAMPOERNA: 'VIRTUAL_ACCOUNT_BSS',
  SINARMAS: 'VIRTUAL_ACCOUNT_SINARMAS',
  MAYBANK: 'VIRTUAL_ACCOUNT_MAYBANK',
};

// Environment-specific configurations
const isProduction = process.env.NODE_ENV === 'production';

const PARTNER_SERVICE_ID = isProduction
  ? {
      // Production values
      CIMB: '    1899',
      BSI: '    6059',
      BCA: '   19008',
      BNC: '99341537',
      BNI: '98829172',
      MANDIRI: '   86188',
      BRI: '   13925',
      BTN: '   95962',
      PERMATA: '    8965',
      DANAMON: '    8922',
      SAHABAT_SAMPOERNA: '   92400',
      SINARMAS: '    8890',
      MAYBANK: '   78676',
    }
  : {
      // Staging values - update these with your staging values
      CIMB: '    1899',
      BSI: '    2020',
      BCA: '   19008',
      BNC: '  903415',
      BNI: '    8492',
      MANDIRI: '   88899',
      BRI: '   13925',
      BTN: '   95962',
      PERMATA: '    8856',
      DANAMON: '    8922',
      SAHABAT_SAMPOERNA: '    6000',
    };

const CUSTOMER_NO = isProduction
  ? {
      // Production values
      CIMB: '9',
      BSI: '9',
      BCA: '9',
      BNC: '',
      BNI: '3',
      MANDIRI: '0',
      BRI: '0',
      BTN: '6',
      PERMATA: '99',
      DANAMON: '9',
      SAHABAT_SAMPOERNA: '0',
      SINARMAS: '1',
      MAYBANK: '6',
    }
  : {
      // Staging values - update these with your staging values
      CIMB: '0',
      BSI: '20',
      BCA: '9',
      BNC: '370',
      BNI: '3',
      MANDIRI: '4',
      BRI: '6',
      BTN: '6',
      PERMATA: '6',
      DANAMON: '6',
      SAHABAT_SAMPOERNA: '1',
    };

module.exports = {
  ALLOWED_VA,
  PARTNER_SERVICE_ID,
  CUSTOMER_NO,
};
