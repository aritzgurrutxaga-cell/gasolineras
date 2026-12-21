"""Pruebas de funciones puras de los generadores SEO y de recomendación."""
import unittest

import generar_recomendacion
import generar_seo


class GeneradorSeoTests(unittest.TestCase):
    def test_slug_normaliza_acentos_y_espacios(self):
        self.assertEqual(generar_seo.slug("A Coruña"), "a-coruna")

    def test_tarjeta_escapa_datos_externos(self):
        html = generar_seo.tarjeta({
            "Rótulo": '<img src=x onerror=alert(1)>',
            "Municipio": "Tolosa",
            "Dirección": "Calle <script>alert(1)</script>",
            "Precio Gasoleo A": "1,539",
            "Precio Gasolina 95 E5": "1,629",
            "Latitud": "43.13",
            "Longitud (WGS84)": "-2.08",
        })
        self.assertNotIn("<img src=x", html)
        self.assertNotIn("<script>", html)
        self.assertIn("&lt;script&gt;", html)

    def test_tarjeta_usa_coordenadas_en_enlace_maps(self):
        html = generar_seo.tarjeta({
            "Rótulo": "Gasolinera",
            "Municipio": "Tolosa",
            "Dirección": "Centro",
            "Precio Gasoleo A": "1.539",
            "Latitud": "43.13",
            "Longitud (WGS84)": "-2.08",
        })
        self.assertIn("destination=43.13,-2.08", html)


class RecomendacionTests(unittest.TestCase):
    def test_noticia_reciente_admite_fecha_iso_sin_zona(self):
        ahora = generar_recomendacion.datetime(2026, 12, 21, 12, tzinfo=generar_recomendacion.timezone.utc)
        self.assertTrue(generar_recomendacion.noticia_es_reciente("2026-12-20T12:00:00", ahora))

    def test_noticia_reciente_admite_fecha_con_zona(self):
        ahora = generar_recomendacion.datetime(2026, 12, 21, 12, tzinfo=generar_recomendacion.timezone.utc)
        self.assertTrue(generar_recomendacion.noticia_es_reciente("2026-12-21T11:00:00+01:00", ahora))

    def test_noticia_futura_o_antigua_no_es_reciente(self):
        ahora = generar_recomendacion.datetime(2026, 12, 21, 12, tzinfo=generar_recomendacion.timezone.utc)
        self.assertFalse(generar_recomendacion.noticia_es_reciente("2026-12-22T12:00:00Z", ahora))
        self.assertFalse(generar_recomendacion.noticia_es_reciente("2026-12-18T12:00:00Z", ahora))

    def test_fecha_noticia_invalida_no_es_reciente(self):
        self.assertFalse(generar_recomendacion.noticia_es_reciente("no-es-una-fecha"))

    def test_formato_precio_ausente_no_rompe(self):
        self.assertEqual(generar_recomendacion.fmt(None), "sin datos")

    def test_formato_precio_valido(self):
        self.assertEqual(generar_recomendacion.fmt(1.539), "1,539")

    def test_estadisticas_calcula_media_minimo_y_mediana(self):
        resultado = generar_recomendacion.estadisticas([
            {"Precio Gasoleo A": "1.500", "Precio Gasolina 95 E5": "1.600"},
            {"Precio Gasoleo A": "1.700", "Precio Gasolina 95 E5": "1.800"},
            {"Precio Gasoleo A": "", "Precio Gasolina 95 E5": "0"},
        ])
        self.assertEqual(resultado["diesel_medio"], 1.6)
        self.assertEqual(resultado["diesel_minimo"], 1.5)
        self.assertEqual(resultado["diesel_mediana"], 1.6)
        self.assertEqual(resultado["diesel_n"], 2)
        self.assertEqual(resultado["g95_n"], 2)

    def test_mas_barata_detecta_empates(self):
        datos = [
            {"Precio Gasoleo A": "1.500", "Rótulo": "A", "Municipio": "Tolosa"},
            {"Precio Gasoleo A": "1.500", "Rótulo": "B", "Municipio": "Ibarra"},
        ]
        ganadora = generar_recomendacion.mas_barata(datos, "Precio Gasoleo A")
        self.assertEqual(ganadora[0], 1.5)
        self.assertEqual(ganadora[3], 1)


    def test_politica_explica_servicios_externos_de_ubicacion(self):
        from pathlib import Path
        html = (Path(__file__).resolve().parents[1] / "privacidad.html").read_text(encoding="utf-8")
        self.assertIn("project-osrm.org", html)
        self.assertIn("OpenStreetMap", html)
        self.assertIn("dirección IP", html)
        self.assertNotIn("no se envía ni se almacena en ningún servidor nuestro", html)

    def test_recomendacion_usa_dos_dias_previos_y_no_muestra_mensaje_insuficiente(self):
        from pathlib import Path
        js = (Path(__file__).resolve().parents[1] / "recomendacion.js").read_text(encoding="utf-8")
        self.assertIn("suficiente: previos.length >= 2", js)
        self.assertIn('if (!r.suficiente) { contenedor.innerHTML = "";', js)
        self.assertNotIn("Histórico insuficiente", js)
        self.assertNotIn("r.deltaPct = -2.0", js)
        self.assertNotIn("r.delta7Pct = -1.2", js)
        self.assertNotIn("factores = [1.012", js)

if __name__ == "__main__":
    unittest.main()
