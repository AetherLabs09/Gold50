const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'data', 'coins.db');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let db = null;

const initDatabase = async () => {
  const SQL = await initSqlJs();
  
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      coin_balance INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      coin_reward INTEGER DEFAULT 10,
      required_duration INTEGER DEFAULT 30,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS browse_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      start_time DATETIME NOT NULL,
      end_time DATETIME,
      duration INTEGER DEFAULT 0,
      completed INTEGER DEFAULT 0,
      coins_earned INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS coin_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      type TEXT NOT NULL,
      description TEXT,
      product_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS activity_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const productCount = db.exec('SELECT COUNT(*) as count FROM products');
  if (productCount.length === 0 || productCount[0].values[0][0] === 0) {
    const products = [
      ['智能手表Pro', '高清彩屏，心率监测，运动追踪，续航7天', '/images/watch.jpg', 15, 30],
      ['无线蓝牙耳机', '主动降噪，Hi-Fi音质，续航30小时', '/images/earphone.jpg', 12, 25],
      ['便携式充电宝', '20000mAh大容量，支持快充，轻薄便携', '/images/powerbank.jpg', 10, 20],
      ['智能台灯', '护眼LED，无极调光，触控开关', '/images/lamp.jpg', 8, 20],
      ['机械键盘', 'RGB背光，青轴手感，全键无冲', '/images/keyboard.jpg', 18, 35],
      ['高清摄像头', '1080P高清，自动对焦，内置麦克风', '/images/camera.jpg', 14, 28],
      ['智能音箱', '语音助手，Hi-Fi音质，智能家居控制', '/images/speaker.jpg', 16, 32],
      ['运动手环', '心率监测，睡眠追踪，防水设计', '/images/bracelet.jpg', 11, 22]
    ];

    products.forEach(p => {
      db.run('INSERT INTO products (name, description, image_url, coin_reward, required_duration) VALUES (?, ?, ?, ?, ?)', p);
    });
  }

  const rulesCount = db.exec('SELECT COUNT(*) as count FROM activity_rules');
  if (rulesCount.length === 0 || rulesCount[0].values[0][0] === 0) {
    const rules = [
      ['参与条件', '所有注册用户均可参与浏览得金币活动', 1],
      ['浏览时长要求', '每款商品需浏览满规定时长（20-35秒不等）方可获得金币', 2],
      ['金币发放标准', '完成浏览后系统自动发放对应数量金币，不同商品金币奖励不同', 3],
      ['每日上限', '每位用户每日最多可获得200金币', 4],
      ['活动有效期', '活动长期有效，最终解释权归平台所有', 5]
    ];

    rules.forEach(r => {
      db.run('INSERT INTO activity_rules (title, content, sort_order) VALUES (?, ?, ?)', r);
    });
  }

  const userCount = db.exec('SELECT COUNT(*) as count FROM users');
  if (userCount.length === 0 || userCount[0].values[0][0] === 0) {
    db.run('INSERT INTO users (username, coin_balance) VALUES (?, ?)', ['demo_user', 100]);
  }

  saveDatabase();
  
  return db;
};

const saveDatabase = () => {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
};

const prepare = (sql) => {
  return {
    run: (...params) => {
      db.run(sql, params);
      saveDatabase();
      const result = db.exec('SELECT last_insert_rowid() as id');
      return { lastInsertRowid: result[0].values[0][0] };
    },
    get: (...params) => {
      const stmt = db.prepare(sql);
      stmt.bind(params);
      if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return row;
      }
      stmt.free();
      return undefined;
    },
    all: (...params) => {
      const results = [];
      const stmt = db.prepare(sql);
      stmt.bind(params);
      while (stmt.step()) {
        results.push(stmt.getAsObject());
      }
      stmt.free();
      return results;
    }
  };
};

const exec = (sql) => {
  db.run(sql);
  saveDatabase();
};

module.exports = {
  initDatabase,
  prepare,
  exec,
  saveDatabase
};
