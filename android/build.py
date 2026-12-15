from pathlib import Path
import subprocess as sp,sys,os,zipfile,shutil,tempfile
root=Path(__file__).resolve().parents[1]
os.chdir(root)
sdk=Path(os.getenv('RICHANG_SDK','F:/RichangSDK'))
bt=sdk/'android-15'; jar=sdk/'android-35/android.jar'
import hashlib
zxing=sdk/'core.jar'
assert hashlib.sha256(zxing.read_bytes()).hexdigest()=='8d8064c1636fdaef7189dd9055c7d59950a8940a12f2293956446ec3c109fd82'
def run(*args):sp.run(list(map(str,args)),check=True)
run(sys.executable,'src/build.py')
release=root/'release';release.mkdir(exist_ok=True)
apk=release/'日常-0.4.0-Android.apk'
with tempfile.TemporaryDirectory(dir=sdk) as tmp:
 d=Path(tmp);assets=d/'assets';assets.mkdir();classes=d/'classes';classes.mkdir()
 shutil.copyfile('日常.html',assets/'index.html')
 run(bt/'aapt2.exe','compile','--dir','android/res','-o',d/'res.zip')
 run(bt/'aapt2.exe','link','-I',jar,'--manifest','android/AndroidManifest.xml','-A',assets,'-o',d/'base.apk',d/'res.zip')
 run('javac','-encoding','UTF-8','--release','8','-cp',str(jar)+os.pathsep+str(zxing),'-d',classes,*Path('android').glob('*.java'))
 run('java','-cp',bt/'lib/d8.jar','com.android.tools.r8.D8','--lib',jar,'--min-api','26','--output',d,zxing,*classes.rglob('*.class'))
 with zipfile.ZipFile(d/'base.apk','a') as z:z.write(d/'classes.dex','classes.dex')
 run(bt/'zipalign.exe','4',d/'base.apk',d/'aligned.apk')
 ks=Path(os.getenv('LOCALAPPDATA'))/'RichangBuild'/'test.p12';ks.parent.mkdir(exist_ok=True)
 if not ks.exists():run('keytool','-genkeypair','-keystore',ks,'-storepass','android','-alias','richang','-keyalg','RSA','-validity','10000','-dname','CN=Richang Local Test')
 signer=['java','-jar',bt/'lib/apksigner.jar']
 run(*signer,'sign','--ks',ks,'--ks-pass','pass:android','--v4-signing-enabled','false','--out',apk,d/'aligned.apk')
 run(*signer,'verify','--verbose',apk)
