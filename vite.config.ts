import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

export default defineConfig({
  plugins: [
    figmaAssetResolver(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
    {
      name: 'midtrans-api-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (req.url === '/api/midtrans-charge' && req.method === 'POST') {
            let body = '';
            req.on('data', chunk => { body += chunk; });
            req.on('end', async () => {
              try {
                const { orderId, totalHarga, bankPilihan, customerDetails, itemDetails } = JSON.parse(body);
                const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
                const authHeader = 'Basic ' + Buffer.from(serverKey + ':').toString('base64');
                
                const hargaFinal = Math.round(Number(totalHarga));
                
                let isiPrompt: any = {
                  payment_type: "bank_transfer",
                  transaction_details: {
                    order_id: orderId,
                    gross_amount: hargaFinal
                  },
                  customer_details: customerDetails || {
                    first_name: "Nama",
                    last_name: "Pelanggan",
                    email: "pelanggan@email.com",
                    phone: "081234567890"
                  },
                  item_details: itemDetails
                };

                // Map payment method to Midtrans parameters
                const method = bankPilihan.toLowerCase();

                if (method === 'gopay') {
                  isiPrompt.payment_type = 'gopay';
                  isiPrompt.gopay = { enable_callback: false };
                } else if (method === 'shopeepay') {
                  isiPrompt.payment_type = 'shopeepay';
                  isiPrompt.shopeepay = { callback_url: 'https://midtrans.com' };
                } else if (method === 'qris') {
                  isiPrompt.payment_type = 'qris';
                  isiPrompt.qris = { acquirer: 'gopay' };
                } else {
                  // BCA, BNI, BRI bank transfer
                  isiPrompt.bank_transfer = { bank: method };
                }

                const midtransResponse = await fetch('https://api.midtrans.com/v2/charge', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': authHeader
                  },
                  body: JSON.stringify(isiPrompt)
                });

                const data = await midtransResponse.json();
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(data));
              } catch (err: any) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
              }
            });
            return;
          }

          if (req.url?.startsWith('/api/midtrans-status') && req.method === 'GET') {
            const url = new URL(req.url, 'http://localhost');
            const orderId = url.searchParams.get('orderId');
            if (!orderId) {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'orderId is required' }));
              return;
            }
            try {
              const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
              const authHeader = 'Basic ' + Buffer.from(serverKey + ':').toString('base64');
              
              const midtransResponse = await fetch(`https://api.midtrans.com/v2/${orderId}/status`, {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                  'Authorization': authHeader
                }
              });

              const data = await midtransResponse.json();
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify(data));
            } catch (err: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: err.message }));
            }
            return;
          }

          next();
        });
      }
    }
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  esbuild: {
    drop: ['console', 'debugger'],
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
