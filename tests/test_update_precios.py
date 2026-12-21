"""Pruebas unitarias de las validaciones de actualización de precios."""
import datetime
import unittest
from unittest.mock import patch

import update_precios


class ValidacionFechaTests(unittest.TestCase):
    @patch.object(update_precios, "hoy_madrid", return_value=datetime.date(2026, 12, 21))
    def test_acepta_fecha_de_hoy(self, _hoy):
        update_precios.exigir_hoy("2026-12-21T09:00:00", "prueba")

    @patch.object(update_precios, "hoy_madrid", return_value=datetime.date(2026, 12, 21))
    def test_rechaza_fecha_antigua(self, _hoy):
        with self.assertRaisesRegex(ValueError, "no de hoy"):
            update_precios.exigir_hoy("2026-12-20T23:59:00", "prueba")

    @patch.object(update_precios, "hoy_madrid", return_value=datetime.date(2026, 12, 21))
    def test_rechaza_fecha_invalida(self, _hoy):
        with self.assertRaisesRegex(ValueError, "no válida"):
            update_precios.exigir_hoy("sin-fecha", "prueba")


class VolumenTests(unittest.TestCase):
    def test_acepta_reduccion_pequena(self):
        update_precios.exigir_volumen([{}] * 900, fichero="/ruta/no/existe")

    def test_rechaza_caida_superior_al_diez_por_ciento(self):
        import json
        import os
        import tempfile
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = os.path.join(carpeta, "precios.json")
            with open(ruta, "w", encoding="utf-8") as f:
                json.dump({"datos": [{}] * 11559}, f)
            with self.assertRaisesRegex(ValueError, "Descarga sospechosa"):
                update_precios.exigir_volumen([{}] * 9112, fichero=ruta)

    def test_acepta_volumen_dentro_del_umbral(self):
        import json
        import os
        import tempfile
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = os.path.join(carpeta, "precios.json")
            with open(ruta, "w", encoding="utf-8") as f:
                json.dump({"datos": [{}] * 10000}, f)
            update_precios.exigir_volumen([{}] * 9000, fichero=ruta)


class NormalizacionTests(unittest.TestCase):
    def test_numero_admite_coma_decimal(self):
        self.assertEqual(update_precios._num("1,539"), 1.539)

    def test_numero_vacio_es_none(self):
        self.assertIsNone(update_precios._num(""))

    def test_clave_coordenadas_redondea(self):
        self.assertEqual(
            update_precios._clave_coords("43,123456", "-2,123456"),
            (43.12346, -2.12346),
        )

    def test_coordenadas_invalidas_son_none(self):
        self.assertIsNone(update_precios._clave_coords("", "x"))


class ComparacionIncrementalTests(unittest.TestCase):
    def test_detecta_nuevas_modificadas_sin_cambios_y_bajas(self):
        import json
        import os
        import tempfile
        anteriores = [
            {"IDEESS": "1", "Precio Gasoleo A": "1,500"},
            {"IDEESS": "2", "Precio Gasoleo A": "1,600"},
            {"IDEESS": "3", "Precio Gasoleo A": "1,700"},
        ]
        nuevos = [
            {"IDEESS": "1", "Precio Gasoleo A": "1,500"},
            {"IDEESS": "2", "Precio Gasoleo A": "1,650"},
            {"IDEESS": "4", "Precio Gasoleo A": "1,800"},
        ]
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = os.path.join(carpeta, "precios.json")
            with open(ruta, "w", encoding="utf-8") as f:
                json.dump({"datos": anteriores}, f)
            resultado, cambios = update_precios.comparar_catalogo_incremental(
                nuevos, fichero=ruta
            )
        self.assertEqual(resultado, nuevos)
        self.assertEqual(cambios, {
            "nuevas": 1, "modificadas": 1, "sin_cambios": 1, "bajas": 1
        })

    def test_rechaza_estaciones_sin_ideess(self):
        import json
        import os
        import tempfile
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = os.path.join(carpeta, "precios.json")
            with open(ruta, "w", encoding="utf-8") as f:
                json.dump({"datos": [{"IDEESS": "1"}]}, f)
            with self.assertRaisesRegex(ValueError, "sin IDEESS"):
                update_precios.comparar_catalogo_incremental(
                    [{"Rótulo": "Sin código"}], fichero=ruta
                )

    def test_rechaza_ideess_duplicados(self):
        import json
        import os
        import tempfile
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = os.path.join(carpeta, "precios.json")
            with open(ruta, "w", encoding="utf-8") as f:
                json.dump({"datos": [{"IDEESS": "1"}]}, f)
            with self.assertRaisesRegex(ValueError, "duplicado"):
                update_precios.comparar_catalogo_incremental(
                    [{"IDEESS": "1"}, {"IDEESS": "1"}], fichero=ruta
                )


if __name__ == "__main__":
    unittest.main()
