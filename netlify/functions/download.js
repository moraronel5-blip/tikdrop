export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Cache-Control': 'no-store'
      },
      body: ''
    };
  }

  const { url, filename } = event.queryStringParameters || {};

  if (!url || !url.startsWith('http')) {
    return {
      statusCode: 400,
      headers: { 'Cache-Control': 'no-store' },
      body: 'URL no válida'
    };
  }

  const safeName = (filename || 'tikdrop_video.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');

  try {
    const response = await fetch(url, {
      method: event.httpMethod === 'HEAD' ? 'HEAD' : 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    });

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers: { 'Cache-Control': 'no-store' },
        body: 'No se pudo obtener el archivo'
      };
    }

    const contentLengthHeader = response.headers.get('content-length');
    const contentLength = contentLengthHeader ? Number(contentLengthHeader) : 0;
    const maxBytes = 5 * 1024 * 1024; // ~5 MB de margen bajo el límite de Netlify Functions

    if (event.httpMethod === 'HEAD') {
      if (contentLength && contentLength > maxBytes) {
        return {
          statusCode: 413,
          headers: {
            'Content-Length': String(contentLength),
            'Cache-Control': 'no-store'
          },
          body: ''
        };
      }
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${safeName}"`,
          ...(contentLengthHeader ? { 'Content-Length': contentLengthHeader } : {}),
          'Cache-Control': 'no-store'
        },
        body: ''
      };
    }

    if (contentLength && contentLength > maxBytes) {
      return {
        statusCode: 413,
        headers: { 'Cache-Control': 'no-store' },
        body: 'Archivo demasiado grande para la función'
      };
    }

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength > maxBytes) {
      return {
        statusCode: 413,
        headers: { 'Cache-Control': 'no-store' },
        body: 'Archivo demasiado grande para la función'
      };
    }

    const base64 = Buffer.from(arrayBuffer).toString('base64');

    return {
      statusCode: 200,
      isBase64Encoded: true,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Cache-Control': 'no-store'
      },
      body: base64
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Cache-Control': 'no-store' },
      body: 'Error al procesar la descarga'
    };
  }
}
