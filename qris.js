const crypto = require('crypto');
const moment = require('moment');

const { VirtualAccount } = require('../../models');
const { Request } = require('../../api/utils/requestDoku');
const { auth: dokuAuth } = require('./index');
const { ALLOWED_VA, PARTNER_SERVICE_ID, CUSTOMER_NO } = require('./paymentMethod');

exports.create = async (amount, externalId, bankCode, name, expirationDate) => {
  try {
    const code = ALLOWED_VA[bankCode];
    if (!code) {
      throw new Error(`Payment Method not supported`);
    }

    const timestamp = moment()
      .tz('Asia/Jakarta')
      .format('YYYY-MM-DDTHH:mm:ssZ');

    const expiration = moment(expirationDate).format('YYYY-MM-DDTHH:mm:ssZ');

    const auth = await dokuAuth(timestamp);
    const endpoint = '/snap-adapter/b2b/v1.0/qr/qr-mpm-generate';

    // const body = {
    //   partnerServiceId: PARTNER_SERVICE_ID[bankCode],
    //   customerNo: CUSTOMER_NO[bankCode],
    //   virtualAccountNo: `${PARTNER_SERVICE_ID[bankCode]}${CUSTOMER_NO[bankCode]}`,
    //   virtualAccountName: name,
    //   trxId: externalId,
    //   virtualAccountTrxType: 'C',
    //   totalAmount: {
    //     value: amount.toFixed(2),
    //     currency: 'IDR',
    //   },
    //   additionalInfo: {
    //     channel: ALLOWED_VA[bankCode],
    //   },
    //   expiredDate: expiration,
    // };

    const body = {
      partnerReferenceNo: externalId,
      amount: {
        value: amount.toFixed(2),
        currency: 'IDR',
      },
      merchantId: '47435',
      terminalId: 'A01',
      validityPeriod: expiration,
      additionalInfo: {
        postalCode: '12190',
        feeType: '1',
      },
    };

    console.log('body', body);

    const minifiedBody = JSON.stringify(body);
    const hashBody = crypto
      .createHash('sha256')
      .update(minifiedBody)
      .digest('hex')
      .toLowerCase();
    const stringToSign = `POST:${endpoint}:${auth.accessToken}:${hashBody}:${timestamp}`;
    const hmacSignature = crypto
      .createHmac('sha512', process.env.DOKU_SECRET_KEY)
      .update(stringToSign)
      .digest('base64');

    const headers = {
      'X-TIMESTAMP': timestamp,
      'X-SIGNATURE': hmacSignature,
      'X-PARTNER-ID': process.env.DOKU_CLIENT_ID,
      'X-EXTERNAL-ID': `CAZH-DC-${Date.now()}`,
      'CHANNEL-ID': 'H2H',
      Authorization: `Bearer ${auth.accessToken}`,
    };

    console.log('headers', headers);

    const { data } = await Request(endpoint, {
      method: 'POST',
      headers,
      data: minifiedBody,
    });

    console.log('result', data);

    await VirtualAccount.create({
      vendor: 'doku',
      bank: `Virtual Account - ${bankCode}`,
      bankCode,
      type: 'invoice',
      status: 'active',
      externalId,
      virtualAccount: data.virtualAccountData.virtualAccountNo.trim(),
      amount,
    });

    // following xendit result that will catch by main system and school app
    return {
      vendor: 'doku',
      copied_account_number: data.virtualAccountData.virtualAccountNo.trim(),
      account_number: data.virtualAccountData.virtualAccountNo.trim(),
      bankCode,
      currency: 'IDR',
      expected_amount: amount,
      total: amount,
      name: data.virtualAccountData.virtualAccountName,
      expirationDate: moment(data.virtualAccountData.expiredDate),
      payload: data,
    };
  } catch (error) {
    console.error('Doku Create VA Error: ', error.response);
    throw error;
  }
};

exports.update = async (externalId, bankCode, expirationDate = null, amount = null) => {
  try {
    const code = ALLOWED_VA[bankCode];
    if (!code) {
      throw new Error(`Payment Method not supported`);
    }

    const timestamp = moment()
      .tz('Asia/Jakarta')
      .format('YYYY-MM-DDTHH:mm:ssZ');

    const expiration = moment(expirationDate).format('YYYY-MM-DDTHH:mm:ssZ');

    const auth = await dokuAuth(timestamp);
    const endpoint = '/virtual-accounts/bi-snap-va/v1.1/transfer-va/update-va';

    const virtualAccount = await VirtualAccount.findOne({
      where: {
        externalId,
        bankCode,
        vendor: 'doku',
      },
    });

    if (!virtualAccount) {
      throw new Error(`Virtual account not found`);
    }

    const partnerServiceId = PARTNER_SERVICE_ID[bankCode];
    const prefix = partnerServiceId.trim();
    const customerNo = virtualAccount.virtualAccount.slice(prefix.length);
    const virtualAccountNo = partnerServiceId + customerNo;

    const body = {
      partnerServiceId,
      customerNo,
      virtualAccountNo,
      trxId: externalId,
      virtualAccountTrxType: 'C',
      virtualAccountName: 'CAZH', // this is temporary -> fixed later
      additionalInfo: {
        channel: ALLOWED_VA[bankCode],
      },
    };

    if (expirationDate) {
      body.expiredDate = expiration;
    }

    // eslint-disable-next-line no-restricted-globals
    if (amount !== null && !isNaN(amount)) {
      body.totalAmount = {
        value: Number(amount).toFixed(2),
        currency: 'IDR',
      };
    }

    console.log('body', body);

    const minifiedBody = JSON.stringify(body);
    const hashBody = crypto
      .createHash('sha256')
      .update(minifiedBody)
      .digest('hex')
      .toLowerCase();
    const stringToSign = `PUT:${endpoint}:${auth.accessToken}:${hashBody}:${timestamp}`;
    const hmacSignature = crypto
      .createHmac('sha512', process.env.DOKU_SECRET_KEY)
      .update(stringToSign)
      .digest('base64');

    const headers = {
      'X-TIMESTAMP': timestamp,
      'X-SIGNATURE': hmacSignature,
      'X-PARTNER-ID': process.env.DOKU_CLIENT_ID,
      'X-EXTERNAL-ID': `CAZH-DU-${Date.now()}`,
      'CHANNEL-ID': 'H2H',
      Authorization: `Bearer ${auth.accessToken}`,
    };

    console.log('headers', headers);

    const { data } = await Request(endpoint, {
      method: 'PUT',
      headers,
      data: minifiedBody,
    });

    console.log('result', data);

    // following xendit result that will catch by main system and school app
    return {
      vendor: 'doku',
      copied_account_number: data.virtualAccountData.virtualAccountNo.trim(),
      account_number: data.virtualAccountData.virtualAccountNo.trim(),
      bankCode,
      currency: 'IDR',
      expected_amount: amount,
      total: amount,
      // name: data.virtualAccountData.virtualAccountName,
      // expirationDate: data.virtualAccountData.expiredDate,
      payload: data,
    };
  } catch (error) {
    console.error('Doku Update VA Error: ', error.response);
    throw error;
  }
};

exports.delete = async (externalId, bankCode) => {
  try {
    const code = ALLOWED_VA[bankCode];
    if (!code) {
      throw new Error(`Payment Method not supported`);
    }

    const timestamp = moment()
      .tz('Asia/Jakarta')
      .format('YYYY-MM-DDTHH:mm:ssZ');

    const auth = await dokuAuth(timestamp);
    const endpoint = '/virtual-accounts/bi-snap-va/v1.1/transfer-va/delete-va';

    const virtualAccount = await VirtualAccount.findOne({
      where: {
        externalId,
        bankCode,
        vendor: 'doku',
      },
    });

    if (!virtualAccount) {
      throw new Error(`Virtual account not found`);
    }

    const partnerServiceId = PARTNER_SERVICE_ID[bankCode];
    const prefix = partnerServiceId.trim();
    const customerNo = virtualAccount.virtualAccount.slice(prefix.length);
    const virtualAccountNo = partnerServiceId + customerNo;

    const body = {
      partnerServiceId,
      customerNo,
      virtualAccountNo,
      trxId: externalId,
      additionalInfo: {
        channel: ALLOWED_VA[bankCode],
      },
    };

    console.log('body', body);

    const minifiedBody = JSON.stringify(body);
    const hashBody = crypto
      .createHash('sha256')
      .update(minifiedBody)
      .digest('hex')
      .toLowerCase();
    const stringToSign = `DELETE:${endpoint}:${auth.accessToken}:${hashBody}:${timestamp}`;
    const hmacSignature = crypto
      .createHmac('sha512', process.env.DOKU_SECRET_KEY)
      .update(stringToSign)
      .digest('base64');

    const headers = {
      'X-TIMESTAMP': timestamp,
      'X-SIGNATURE': hmacSignature,
      'X-PARTNER-ID': process.env.DOKU_CLIENT_ID,
      'X-EXTERNAL-ID': `CAZH-DD-${Date.now()}`,
      'CHANNEL-ID': 'H2H',
      Authorization: `Bearer ${auth.accessToken}`,
    };

    console.log('headers', headers);

    const { data } = await Request(endpoint, {
      method: 'DELETE',
      headers,
      data: minifiedBody,
    });

    console.log('result', data);

    // following xendit result that will catch by main system and school app
    return {
      vendor: 'doku',
      copied_account_number: data.virtualAccountData.virtualAccountNo.trim(),
      account_number: data.virtualAccountData.virtualAccountNo.trim(),
      bankCode,
      // currency: 'IDR',
      // expected_amount: amount,
      // total: amount,
      // name: data.virtualAccountData.virtualAccountName,
      // expirationDate: data.virtualAccountData.expiredDate,
      payload: data,
    };
  } catch (error) {
    console.error('Doku Delete VA Error: ', error.response);
    throw error;
  }
};

exports.status = async (externalId, bankCode) => {
  try {
    const code = ALLOWED_VA[bankCode];
    if (!code) {
      throw new Error(`Payment Method not supported`);
    }

    const timestamp = moment()
      .tz('Asia/Jakarta')
      .format('YYYY-MM-DDTHH:mm:ssZ');

    const auth = await dokuAuth(timestamp);
    const endpoint = '/orders/v1.0/transfer-va/status';

    console.log(auth);

    const virtualAccount = await VirtualAccount.findOne({
      where: {
        externalId,
        bankCode,
        vendor: 'doku',
      },
    });

    if (!virtualAccount) {
      throw new Error(`Virtual account not found`);
    }

    const partnerServiceId = PARTNER_SERVICE_ID[bankCode];
    const prefix = partnerServiceId.trim();
    const customerNo = virtualAccount.virtualAccount.slice(prefix.length);
    const virtualAccountNo = partnerServiceId + customerNo;

    const body = {
      partnerServiceId,
      customerNo,
      virtualAccountNo,
      // inquiryRequestId: externalId,
      paymentRequestId: 'CAZH-DC-1758097966822',
      additionalInfo: {},
    };

    console.log('body', body);

    const minifiedBody = JSON.stringify(body);
    const hashBody = crypto
      .createHash('sha256')
      .update(minifiedBody)
      .digest('hex')
      .toLowerCase();
    const stringToSign = `POST:${endpoint}:${auth.accessToken}:${hashBody}:${timestamp}`;
    const hmacSignature = crypto
      .createHmac('sha512', process.env.DOKU_SECRET_KEY)
      .update(stringToSign)
      .digest('base64');

    const headers = {
      'X-TIMESTAMP': timestamp,
      'X-SIGNATURE': hmacSignature,
      'X-PARTNER-ID': process.env.DOKU_CLIENT_ID,
      'X-EXTERNAL-ID': `CAZH-DD-${Date.now()}`,
      'CHANNEL-ID': 'H2H',
      Authorization: `Bearer ${auth.accessToken}`,
    };

    console.log('headers', headers);

    const { data } = await Request(endpoint, {
      method: 'POST',
      headers,
      data: minifiedBody,
    });

    console.log('result', data);

    // following xendit result that will catch by main system and school app
    return {
      vendor: 'doku',
      copied_account_number: data.virtualAccountData.virtualAccountNo.trim(),
      account_number: data.virtualAccountData.virtualAccountNo.trim(),
      bankCode,
      // currency: 'IDR',
      // expected_amount: amount,
      // total: amount,
      // name: data.virtualAccountData.virtualAccountName,
      // expirationDate: data.virtualAccountData.expiredDate,
      payload: data,
    };
  } catch (error) {
    console.error('Doku Delete VA Error: ', error);
    throw error;
  }
};
