require('dotenv').config();
const express = require('express');
const sql = require('mssql');
const validator = require('validator');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Configuración de Azure SQL
const config = {
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
        encrypt: true,
        trustServerCertificate: false
    }
};

// Ruta principal
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// Ruta para guardar usuario (con seguridad)
app.post('/api/usuarios', async (req, res) => {
    try {
        let { nombre, email, comentario } = req.body;

        // VALIDACIÓN
        if (!nombre || !email) {
            return res.status(400).json({ error: 'Nombre y email son obligatorios' });
        }

        // SANITIZACIÓN
        nombre = validator.escape(nombre.trim());
        email = validator.normalizeEmail(email.trim());
        comentario = comentario ? validator.escape(comentario.trim()) : '';

        // Validar formato de email
        if (!validator.isEmail(email)) {
            return res.status(400).json({ error: 'Email inválido' });
        }

        // Conectar a base de datos
        const pool = await sql.connect(config);

        // CONSULTA PARAMETRIZADA (previene SQL Injection)
        const result = await pool.request()
            .input('nombre', sql.NVarChar, nombre)
            .input('email', sql.NVarChar, email)
            .input('comentario', sql.NVarChar, comentario)
            .query('INSERT INTO usuarios (nombre, email, comentario) VALUES (@nombre, @email, @comentario)');

        res.json({ 
            success: true, 
            mensaje: 'Usuario registrado exitosamente' 
        });

    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ error: 'Error al registrar usuario' });
    }
});

// Ruta para obtener usuarios
app.get('/api/usuarios', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM usuarios ORDER BY fecha_registro DESC');
        res.json(result.recordset);
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ error: 'Error al obtener usuarios' });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});