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


if __name__ == "__main__":
    unittest.main()
