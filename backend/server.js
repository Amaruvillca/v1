import express from 'express';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import cors from 'cors';
import 'dotenv/config';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const app = express();

// CONFIGURACIÓN MULTER PARA SUBIR ARCHIVOS
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, './img/producto_v/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'color_' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    // Solo permitir imágenes
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de imagen'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB límite
  }
});


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuración de la base de datos SQLite
let db;

async function initDatabase() {
  try {
    db = await open({
      filename: process.env.DB_PATH || './v1.db',
      driver: sqlite3.Database
    });

    

    console.log('Base de datos SQLite conectada y tablas verificadas');
  } catch (error) {
    console.error('Error inicializando la base de datos:', error);
    process.exit(1);
  }
}

// Ruta de ejemplo: Obtener datos
app.get('/api/productos', async (req, res) => {
  try {
    const productos = await db.all('SELECT * FROM producto ORDER BY id_producto DESC');
    res.json(productos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


app.post('/api/productos', async (req, res) => {
  try {
    const { nombre, precio } = req.body;
    
    // Validaciones básicas
    if (!nombre || !precio) {
      return res.status(400).json({ error: 'Nombre y precio son requeridos' });
    }

    const result = await db.run(
      'INSERT INTO productos (nombre, precio) VALUES (?, ?)',
      [nombre, parseFloat(precio)]
    );
    
    res.json({ 
      id: result.lastID, 
      nombre, 
      precio: parseFloat(precio),
      message: 'Producto creado exitosamente'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/productos/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar si el producto existe
    const producto = await db.get('SELECT * FROM producto WHERE id_producto = ?', [id]);

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    // Retornar el producto encontrado
    res.json(producto);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get('/api/productos_color/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar si el producto existe
    const producto = await db.all('SELECT * FROM color_producto WHERE id_producto = ?', [id]);

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    // Retornar el producto encontrado
    res.json(producto);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/productos_talla/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar si el producto existe
    const producto = await db.all('SELECT * FROM talla_producto WHERE id_color_producto = ?', [id]);

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    // Retornar el producto encontrado
    res.json(producto);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// Ruta para actualizar datos
app.put('/api/productos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, precio } = req.body;

    // Verificar si el producto existe
    const producto = await db.get('SELECT * FROM productos WHERE id = ?', [id]);
    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    await db.run(
      'UPDATE productos SET nombre = ?, precio = ? WHERE id = ?',
      [nombre, parseFloat(precio), id]
    );
    
    res.json({ message: 'Producto actualizado exitosamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Ruta para eliminar datos
app.delete('/api/productos/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar si el producto existe
    const producto = await db.get('SELECT * FROM productos WHERE id = ?', [id]);
    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    await db.run('DELETE FROM productos WHERE id = ?', [id]);
    res.json({ message: 'Producto eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});




// ... tus otras rutas existentes ...

// Ruta para agregar color_producto con sus tallas
app.post('/api/productos_color', upload.single('imagen'), async (req, res) => {
  try {
    console.log('Body recibido:', req.body);
    console.log('Archivo recibido:', req.file);
    let name = process.env.NAME_API;
    
    
    const { id_producto, color, codigo, descripcion, image_type, imagen_url } = req.body;
    
    // Validaciones básicas
    if (!id_producto || !color || !codigo) {
      return res.status(400).json({ 
        error: 'id_producto, color y codigo son requeridos' 
      });
    }
//req.file.filename = name+req.file.filename;

    let imagenNombre = null;

    // Manejar imagen según el tipo
    //if (image_type === 'file') {
      // Si se subió un archivo
       if (req.file) {
      const fs = await import('fs/promises');
      const path = await import('path');
      
      // Crear nuevo nombre
      const nuevoNombre = name + req.file.filename;
      const nuevoPath = path.join(path.dirname(req.file.path), nuevoNombre);
      
      // Renombrar archivo
      await fs.rename(req.file.path, nuevoPath);
      
      // Actualizar req.file
      req.file.filename = nuevoNombre;
      req.file.path = nuevoPath;
      
      imagenNombre = nuevoNombre;
      console.log('Imagen guardada como:', imagenNombre);
    }
    /*} else if (image_type === 'url' && imagen_url) {
      // Si se usa URL, guardar la URL
      imagenNombre = imagen_url;
      console.log('Usando URL de imagen:', imagenNombre);
    }*/

    // Insertar en color_producto
    const resultColor = await db.run(
      `INSERT INTO color_producto 
       (colores, cod_producto, descripcion, imagen, id_producto) 
       VALUES (?, ?, ?, ?, ?)`,
      [color, codigo, descripcion || '', imagenNombre, id_producto]
    );

    const id_color_producto = resultColor.lastID;
    console.log('Color insertado con ID:', id_color_producto);

    // Procesar tallas si existen
    if (req.body.talla && Array.isArray(req.body.talla)) {
      const tallas = req.body.talla;
      const stocks = req.body.stock || [];
      
      console.log('Procesando tallas:', tallas);
      
      for (let i = 0; i < tallas.length; i++) {
        if (tallas[i] && stocks[i] !== undefined) {
          await db.run(
            `INSERT INTO talla_producto 
             (talla, stock, descripcion, id_color_producto) 
             VALUES (?, ?, ?, ?)`,
            [tallas[i], parseInt(stocks[i]), '', id_color_producto]
          );
          console.log(`Talla insertada: ${tallas[i]} - Stock: ${stocks[i]}`);
        }
      }
    }

    res.json({ 
      success: true,
      id_color_producto: id_color_producto,
      message: 'Color y tallas agregados exitosamente'
    });

  } catch (error) {
    console.error('Error al agregar color_producto:', error);
    
    // Si hay un error, eliminar la imagen subida si existe
    if (req.file) {
      const fs = await import('fs/promises');
      try {
        await fs.unlink(req.file.path);
        console.log('Archivo eliminado por error:', req.file.path);
      } catch (unlinkError) {
        console.error('Error al eliminar archivo:', unlinkError);
      }
    }
    
    res.status(500).json({ 
      error: 'Error al guardar el color: ' + error.message 
    });
  }
});

// ... el resto de tu código (manejo de errores, inicialización) ...



// Obtener un color_producto específico con sus tallas
app.get('/api/color_producto/:id_color_producto', async (req, res) => {
  try {
    const { id_color_producto } = req.params;

    console.log('Buscando color_producto con ID:', id_color_producto);

    // 1. Obtener el color_producto
    const colorProducto = await db.get(
      'SELECT * FROM color_producto WHERE id_color_producto = ?', 
      [id_color_producto]
    );

    if (!colorProducto) {
      return res.status(404).json({ 
        error: 'Color producto no encontrado' 
      });
    }

    // 2. Obtener las tallas asociadas a este color
    const tallas = await db.all(
      'SELECT * FROM talla_producto WHERE id_color_producto = ? ORDER BY talla',
      [id_color_producto]
    );

    // 3. Combinar la información
    const resultado = {
      ...colorProducto,
      tallas: tallas || []
    };

    console.log('Color producto encontrado:', resultado);
    
    res.json(resultado);

  } catch (error) {
    console.error('Error al obtener color_producto:', error);
    res.status(500).json({ 
      error: 'Error al obtener el color: ' + error.message 
    });
  }
});




// Ruta de salud para verificar que el servidor funciona
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Servidor funcionando correctamente' });
});

// Manejo de errores global
app.use((error, req, res, next) => {
  console.error('Error no manejado:', error);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// Inicializar la base de datos y el servidor
initDatabase().then(() => {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
  });
}).catch(error => {
  console.error('Error al iniciar la aplicación:', error);
});