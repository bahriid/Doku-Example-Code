/* eslint-disable no-useless-catch */
/* eslint-disable-next-line camelcase */
const crypto = require('crypto');
const { Request } = require('../../api/utils/requestDoku');
const { H2H } = require('../../models');

exports.auth = async (timestamp) => {
  try {
    const h2h = await H2H.findOne({
      where: {
        code: 'doku',
      },
    });
    if (!h2h) {
      throw new Error('Unrecognized Vendor!');
    }

    const stringToSign = `${process.env.DOKU_CLIENT_ID}|${timestamp}`;

    const sign = crypto.createSign('RSA-SHA256');
    sign.update(stringToSign);
    sign.end();
    const signature = sign.sign(h2h.privateKey, 'base64');

    const { data } = await Request('/authorization/v1/access-token/b2b', {
      method: 'POST',
      headers: {
        'X-Signature': signature,
        'X-Timestamp': timestamp,
        'X-Client-Key': process.env.DOKU_CLIENT_ID,
      },
      data: {
        grantType: 'client_credentials',
      },
    });

    return data;
  } catch (error) {
    console.error('Doku Auth Error: ', error);
    throw error;
  }
};
