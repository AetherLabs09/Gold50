const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase, prepare } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const startServer = async () => {
  await initDatabase();
  
  app.use(express.static(path.join(__dirname, '../frontend/dist')));

  app.get('/api/products', (req, res) => {
    try {
      const products = prepare('SELECT * FROM products ORDER BY created_at DESC').all();
      res.json({ code: 0, data: products, message: 'success' });
    } catch (error) {
      res.status(500).json({ code: -1, message: error.message });
    }
  });

  app.get('/api/user/:id', (req, res) => {
    try {
      const user = prepare('SELECT id, username, coin_balance, created_at FROM users WHERE id = ?').get(req.params.id);
      if (!user) {
        return res.status(404).json({ code: -1, message: '用户不存在' });
      }
      res.json({ code: 0, data: user, message: 'success' });
    } catch (error) {
      res.status(500).json({ code: -1, message: error.message });
    }
  });

  app.get('/api/user/:id/daily-progress', (req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const progress = prepare(`
        SELECT 
          COUNT(*) as total_browsed,
          SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed_count,
          COALESCE(SUM(CASE WHEN completed = 1 THEN coins_earned ELSE 0 END), 0) as today_coins
        FROM browse_records
        WHERE user_id = ? AND DATE(start_time) = ?
      `).get(req.params.id, today);
      
      res.json({ code: 0, data: progress, message: 'success' });
    } catch (error) {
      res.status(500).json({ code: -1, message: error.message });
    }
  });

  app.post('/api/browse/start', (req, res) => {
    try {
      const { user_id, product_id } = req.body;
      
      const product = prepare('SELECT * FROM products WHERE id = ?').get(product_id);
      if (!product) {
        return res.status(404).json({ code: -1, message: '商品不存在' });
      }

      const today = new Date().toISOString().split('T')[0];
      const todayRecords = prepare(`
        SELECT COUNT(*) as count FROM browse_records
        WHERE user_id = ? AND product_id = ? AND DATE(start_time) = ? AND completed = 1
      `).get(user_id, product_id, today);

      if (todayRecords.count > 0) {
        return res.json({ code: -1, message: '今日已完成该商品浏览任务' });
      }

      const startTime = new Date().toISOString();
      const result = prepare(`
        INSERT INTO browse_records (user_id, product_id, start_time)
        VALUES (?, ?, ?)
      `).run(user_id, product_id, startTime);

      res.json({ 
        code: 0, 
        data: { 
          record_id: result.lastInsertRowid,
          start_time: startTime,
          required_duration: product.required_duration,
          coin_reward: product.coin_reward
        }, 
        message: 'success' 
      });
    } catch (error) {
      res.status(500).json({ code: -1, message: error.message });
    }
  });

  app.post('/api/browse/end', (req, res) => {
    try {
      const { record_id, user_id } = req.body;
      
      const record = prepare(`
        SELECT br.*, p.coin_reward, p.required_duration
        FROM browse_records br
        JOIN products p ON br.product_id = p.id
        WHERE br.id = ? AND br.user_id = ?
      `).get(record_id, user_id);

      if (!record) {
        return res.status(404).json({ code: -1, message: '浏览记录不存在' });
      }

      if (record.completed === 1) {
        return res.json({ code: -1, message: '该浏览任务已完成' });
      }

      const endTime = new Date();
      const startTime = new Date(record.start_time);
      const duration = Math.floor((endTime - startTime) / 1000);

      const completed = duration >= record.required_duration ? 1 : 0;
      const coinsEarned = completed ? record.coin_reward : 0;

      prepare(`
        UPDATE browse_records
        SET end_time = ?, duration = ?, completed = ?, coins_earned = ?
        WHERE id = ?
      `).run(endTime.toISOString(), duration, completed, coinsEarned, record_id);

      if (completed) {
        prepare(`
          UPDATE users SET coin_balance = coin_balance + ? WHERE id = ?
        `).run(coinsEarned, user_id);

        prepare(`
          INSERT INTO coin_transactions (user_id, amount, type, description, product_id)
          VALUES (?, ?, 'earn', ?, ?)
        `).run(user_id, coinsEarned, `浏览商品获得金币`, record.product_id);
      }

      const updatedUser = prepare('SELECT id, username, coin_balance FROM users WHERE id = ?').get(user_id);

      res.json({ 
        code: 0, 
        data: { 
          completed,
          duration,
          coins_earned: coinsEarned,
          coin_balance: updatedUser.coin_balance
        }, 
        message: completed ? '恭喜获得金币！' : '浏览时长不足，未获得金币' 
      });
    } catch (error) {
      res.status(500).json({ code: -1, message: error.message });
    }
  });

  app.get('/api/rules', (req, res) => {
    try {
      const rules = prepare('SELECT * FROM activity_rules ORDER BY sort_order').all();
      res.json({ code: 0, data: rules, message: 'success' });
    } catch (error) {
      res.status(500).json({ code: -1, message: error.message });
    }
  });

  app.get('/api/coin-transactions/:userId', (req, res) => {
    try {
      const { page = 1, pageSize = 20 } = req.query;
      const offset = (page - 1) * pageSize;
      
      const transactions = prepare(`
        SELECT ct.*, p.name as product_name
        FROM coin_transactions ct
        LEFT JOIN products p ON ct.product_id = p.id
        WHERE ct.user_id = ?
        ORDER BY ct.created_at DESC
        LIMIT ? OFFSET ?
      `).all(req.params.userId, parseInt(pageSize), offset);

      const total = prepare('SELECT COUNT(*) as count FROM coin_transactions WHERE user_id = ?').get(req.params.userId);

      res.json({ 
        code: 0, 
        data: {
          list: transactions,
          total: total.count,
          page: parseInt(page),
          pageSize: parseInt(pageSize)
        }, 
        message: 'success' 
      });
    } catch (error) {
      res.status(500).json({ code: -1, message: error.message });
    }
  });

  app.get('/api/browse-records/:userId', (req, res) => {
    try {
      const { page = 1, pageSize = 20 } = req.query;
      const offset = (page - 1) * pageSize;
      
      const records = prepare(`
        SELECT br.*, p.name as product_name, p.image_url
        FROM browse_records br
        JOIN products p ON br.product_id = p.id
        WHERE br.user_id = ?
        ORDER BY br.created_at DESC
        LIMIT ? OFFSET ?
      `).all(req.params.userId, parseInt(pageSize), offset);

      const total = prepare('SELECT COUNT(*) as count FROM browse_records WHERE user_id = ?').get(req.params.userId);

      res.json({ 
        code: 0, 
        data: {
          list: records,
          total: total.count,
          page: parseInt(page),
          pageSize: parseInt(pageSize)
        }, 
        message: 'success' 
      });
    } catch (error) {
      res.status(500).json({ code: -1, message: error.message });
    }
  });

  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer().catch(console.error);
