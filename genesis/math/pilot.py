"""Independent Arb enclosure of the median savings from paired pilot records."""
import json, re, sys, datetime
from decimal import Decimal
from flint import arb,ctx
ctx.prec=160
def scaled(v):
    if not re.fullmatch(r'[0-9]{1,6}(?:\.[0-9]{1,3})?',str(v)): raise ValueError('Expected nonnegative minutes with at most three decimal places')
    return int(Decimal(str(v))*1000)
def evaluate(rows,error):
    radius=scaled(error)
    days=set()
    lower=[];upper=[]
    misses=0
    for row in rows:
        if row.get('area')!='30-day pilot':continue
        date=row['date']
        if datetime.date.fromisoformat(date).isoformat()!=date or date in days or not '2026-12-13'<=date<='2027-01-11':raise ValueError('Invalid or repeated pilot date')
        days.add(date)
        m,a=scaled(row['manual']),scaled(row['assisted'])
        if m<=radius:raise ValueError('Manual interval must be strictly positive')
        if not str(row['missed']).isdigit():raise ValueError('Invalid missed count')
        misses+=int(row['missed'])
        # Positive denominators. The savings rate increases in m and decreases in a.
        for x,y,vector in [(m-radius,a+radius,lower),(m+radius,max(0,a-radius),upper)]:
            vector.append(arb(100*(x-y))/arb(x))
    n=len(days)
    if not n:return {'pairs':0,'status':'INSUFFICIENT'}
    def median(v):
        v.sort()
        return (v[(n-1)//2]+v[n//2])/2
    lo=median([x.lower() for x in lower])
    hi=median([x.upper() for x in upper])
    status='HOLD' if misses else 'INSUFFICIENT' if n<10 else 'PASS' if lo>=20 else 'FAIL' if hi<20 else 'UNCERTAIN'
    return {'pairs':n,'misses':misses,'error_minutes':error,'lower_percent':str(lo),'upper_percent':str(hi),'status':status}
if __name__=='__main__':
    if len(sys.argv)==3:
        print(json.dumps(evaluate(json.load(open(sys.argv[1])),sys.argv[2])))
    else:
        cases=[dict(area='30-day pilot',date=f'2026-12-{i}',manual='10',assisted='8',missed='0') for i in range(13,23)]
        tests=[('8','0','PASS'),('8','0.1','UNCERTAIN'),('8.5','0.1','FAIL'),('7.5','0.1','PASS')]
        for duration,error,expected in tests:
            answer=evaluate([dict(r,assisted=duration) for r in cases],error)
            if answer['status']!=expected:raise AssertionError(answer)
        cases[0]['missed']='1'
        if evaluate(cases,'0')['status']!='HOLD':raise AssertionError()
        print('PASS Arb synthetic median at threshold, straddling, above, below and missed issue')
