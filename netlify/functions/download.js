export async function handler(event) {
  const { url, filename } = event.queryStringParameters || {};

  if (!url || !url.startsWith('http')) {
    return {
      statusCode: 400,
      body: 'URL no válida'
    };
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    });

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: 'No se pudo obtener el archivo'
      };
    }

    const contentType = response.headers.get('content-type') || 'video/mp4';
    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const safeName = (filename || 'tikdrop_video.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');

    return {
      statusCode: 200,
      isBase64Encoded: true,
      headers: {
        'Content-Type': contentType,
        // Esta cabecera obliga a iPhone y Android a DESCARGAR el archivo, no reproducirlo
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Cache-Control': 'no-store'
      },
      body: base64
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: 'Error al procesar la descarga'
    };
  }
}