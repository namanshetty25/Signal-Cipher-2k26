export const $ = selector => document.querySelector(selector);
export const route = stage => '/challenges/' + stage;
export const number = stage => String(stage).padStart(2, '0');

export async function request(url, body) {
  const response = await fetch(url, body === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const data = await response.json();
  return { status: response.status, ok: response.ok, data };
}
