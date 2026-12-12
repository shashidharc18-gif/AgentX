import unittest
from unittest.mock import patch
import httpx,agents as a,json
class Providers(unittest.TestCase):
    def test_providers(self):
        raw=json.dumps({'facts':[],'roles':[]})
        good=httpx.Response(200,json={'candidates':[{'content':{'parts':[{'text':raw}]}}]})
        second=httpx.Response(200,json={'choices':[{'message':{'content':raw}}]})
        with patch.object(a,'KEY',True),patch.object(a,'ENABLED',['gemini','nvidia']),patch.object(a,'PROVIDERS',{'gemini':('fake1','g'),'nvidia':('fake2','n')}):
            for responses,expected in [([good],'gemini+local'),([httpx.Response(429),second],'nvidia+local'),([httpx.Response(200,json={}),second],'nvidia+local'),([httpx.Response(403),httpx.Response(401)],'local-fallback')]:
                with self.subTest(expected=expected),patch.object(a.httpx,'post',side_effect=responses) as post:
                    parsed,mode=a.extract([(1,'Python')])
                    self.assertEqual(mode,expected)
                    self.assertEqual(parsed.facts[0].skill,'Python')
                    self.assertEqual(post.call_count,len(responses))
                    self.assertEqual(post.call_args_list[0].kwargs['headers'],{'x-goog-api-key':'fake1'})
                    if len(responses)==2:
                        self.assertEqual(post.call_args_list[1].kwargs['headers'],{'Authorization':'Bearer fake2'})
