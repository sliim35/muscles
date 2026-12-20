# Studio pictures of the Z-Anatomy body for the "stage" design. The .blend is opened read only and never saved.
# args: <blend> <out dir> <jobs: comma list of pass names> <scale: 1 = full size> <samples>
import sys,re,math,json,os,bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
BLEND,OUT,JOBS,SCALE,SAMPLES=sys.argv[-5:]
SCALE=float(SCALE); SAMPLES=int(SAMPLES)
bpy.context.preferences.filepaths.use_scripts_auto_execute=False
bpy.ops.wm.open_mainfile(filepath=BLEND,load_ui=False,use_scripts=False)
src=bpy.context.scene; top={c.name:c for c in src.collection.children}
HIDE=re.compile(r"fascia|bursa|sheath|retinaculum|septum|aponeuros|galea|\.[gj]$|^\(",re.I)
def show(l):
    for c in l.children: show(c)
    l.hide_viewport=False; l.exclude=False; l.collection.hide_viewport=False; l.collection.hide_render=False
show(bpy.context.view_layer.layer_collection)
sc=bpy.data.scenes.new("stage")
def mat(name,rgb,rough,sss=0,coat=0,spec=.5,bump=0,emit=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*rgb,1); b.inputs["Roughness"].default_value=rough
    b.inputs["Specular IOR Level"].default_value=spec; b.inputs["Coat Weight"].default_value=coat; b.inputs["Coat Roughness"].default_value=.3
    b.inputs["Subsurface Weight"].default_value=sss; b.inputs["Subsurface Scale"].default_value=.006; b.inputs["Subsurface Radius"].default_value=(1,.3,.2)
    if emit:
        b.inputs["Emission Color"].default_value=(*rgb,1); b.inputs["Emission Strength"].default_value=emit
    if bump:
        n=t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=260; n.inputs["Detail"].default_value=4
        u=t.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value=bump; u.inputs["Distance"].default_value=.0006
        t.links.new(n.outputs[0],u.inputs["Height"]); t.links.new(u.outputs[0],b.inputs["Normal"])
    return m
def k(rgb,f): return tuple(c*f for c in rgb)
STONE=(.168,.148,.132); TEND=(.36,.32,.28); BONE=(.26,.235,.21)
M={ "stone":mat("stone",STONE,.46,0,.18,.5,.25), "tendon":mat("tendon",TEND,.42,0,.2), "bone":mat("bone",BONE,.6), "dark":mat("dark",k(STONE,.5),.6),
    "stoneD":mat("stoneD",k(STONE,.6),.56,0,0,.32,.25), "tendonD":mat("tendonD",k(TEND,.5),.55,0,0,.3), "boneD":mat("boneD",k(BONE,.5),.65,0,0,.3), "darkD":mat("darkD",k(STONE,.2),.65,0,0,.2),
    "eye":mat("eye",STONE,.6,0,0,.3), "eyeD":mat("eyeD",k(STONE,.6),.7,0,0,.2),
    "red":mat("red",tuple(float(x) for x in os.environ.get("RED",".50,.045,.02").split(",")),float(os.environ.get("REDR",".6")),.25,0,float(os.environ.get("REDS",".35")),0,float(os.environ.get("EMIT","0"))), "redT":mat("redT",(.66,.52,.41),.45,.2,.12,.5,0,0),
    "ivory":mat("ivory",(.25,.222,.185),.5,.15,.1,.5,.2,0), "ivoryT":mat("ivoryT",(.36,.34,.30),.45,.1,.12,.5,0,0)}
def flat(name,v):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    e=t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value=(v,v,v,1); o=t.nodes.new("ShaderNodeOutputMaterial"); t.links.new(e.outputs[0],o.inputs[0]); return m
_b=M["red"].node_tree.nodes["Principled BSDF"]; _b.inputs["Sheen Weight"].default_value=float(os.environ.get("SHEEN","1")); _b.inputs["Sheen Roughness"].default_value=.4; _b.inputs["Sheen Tint"].default_value=(1,.78,.62,1)
def fibres(m,strength):
    t=m.node_tree; b=t.nodes["Principled BSDF"]
    co=t.nodes.new("ShaderNodeTexCoord"); mp=t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1,1,float(os.environ.get("FIBZ",".035")))
    n=t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=float(os.environ.get("FIBS","420")); n.inputs["Detail"].default_value=3
    u=t.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value=strength; u.inputs["Distance"].default_value=.0012
    t.links.new(co.outputs["Object"],mp.inputs["Vector"]); t.links.new(mp.outputs[0],n.inputs["Vector"]); t.links.new(n.outputs[0],u.inputs["Height"]); t.links.new(u.outputs[0],b.inputs["Normal"])
fibres(M["red"],float(os.environ.get("FIB",".6"))); fibres(M["ivory"],float(os.environ.get("FIB",".6")))
M["maskW"]=flat("maskW",1); M["maskK"]=flat("maskK",0)
EYES=re.compile(r"^(Sclera|Cornea)\.[lr]$")
REGION=json.load(open(os.environ["REGION"])) if os.environ.get("REGION") else None
LSET=set(REGION["muscles"])|set(REGION["bones"]) if REGION else set()
RSET=LSET|set(REGION["context"]) if REGION else set()
objs=[]
for kind,cn in (("m","4: Muscular system"),("b","1: Skeletal system"),("e","7: Nervous system & Sense organs")):
    for o in list(top[cn].all_objects):
        if o.type!="MESH" or HIDE.search(o.name): continue
        if kind=="e" and not EYES.match(o.name): continue
        names=[(s.material.name if s.material else "") for s in o.material_slots]
        if names and re.match(r"Bursa|Fascia|Articular capsule",names[0]): continue
        try: sc.collection.objects.link(o)
        except RuntimeError: continue
        o.hide_render=False; o.hide_viewport=False; objs.append((kind,o,names))
print("objects",len(objs),bpy.app.version_string)
def dress(sel=None,look="red",dim=False,hide=None,region=False):
    d="D" if dim else ""
    for kind,o,names in objs:
        o.hide_render=bool(hide and hide.search(o.name)) or bool(region and o.name not in (LSET if region=="limb" else RSET))
        s_=bool(sel and sel.search(o.name))
        # the lit muscle throws no coloured light on its neighbours: three.js has no bounce either
        o.visible_diffuse=not s_; o.visible_glossy=not s_
        if not o.material_slots: o.data.materials.append(M["stone"]); names.append("")
        for s,n in zip(o.material_slots,names):
            s.link="OBJECT"; ten=n in("Tendon","Ligament")
            if look=="mask": s.material=M["maskW"] if s_ else M["maskK"]
            elif s_: s.material=M[look+"T"] if ten else M[look]
            elif kind=="e": s.material=M["eye"+d]
            elif kind=="b": s.material=M["eye"+d] if n.startswith("Teeth") else M["bone"+d]
            else: s.material=M["tendon"+d] if ten else M["stone"+d]
sc.render.engine="CYCLES"; c=sc.cycles; c.samples=SAMPLES; c.use_denoising=True; c.max_bounces=4
p=bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type="METAL"; p.get_devices()
for d in p.devices: d.use=d.type=="METAL"
c.device="GPU"
sc.render.film_transparent=True; sc.render.image_settings.file_format="PNG"; sc.render.image_settings.color_mode="RGBA"
print("VT",[i.identifier for i in type(sc.view_settings).bl_rna.properties["view_transform"].enum_items])
try: sc.view_settings.view_transform="Khronos PBR Neutral"; sc.view_settings.look="None"
except Exception as ex: print("VTERR",ex)
w=bpy.data.worlds.new("w"); w.use_nodes=True; bg=w.node_tree.nodes["Background"]; sc.world=w
bg.inputs[0].default_value=(1,.95,.9,1); bg.inputs[1].default_value=.035
lights={}
def area(n,size,sizey=None):
    l=bpy.data.lights.new(n,"AREA"); l.shape="RECTANGLE"; l.size=size; l.size_y=sizey or size; o=bpy.data.objects.new(n,l); sc.collection.objects.link(o); lights[n]=o; o.visible_camera=False
area("key",1.3,1.9); area("rimR",.4,2.6); area("rimL",.4,2.6); area("top",1.4,.8); area("fill",2.4); area("spot",*[float(x) for x in os.environ.get("SPOTSIZE","1.0,1.4").split(",")])
cam=bpy.data.objects.new("cam",bpy.data.cameras.new("cam")); cam.data.clip_end=50; sc.collection.objects.link(cam); sc.camera=cam
def aim(o,pos,at): o.location=pos; o.rotation_euler=(Vector(at)-Vector(pos)).to_track_quat("-Z","Y").to_euler()
# camera: target, distance, yaw, elevation, lens, resolution
CAMS={"body":((0,0,.845),5.75,24,3,110,(1400,2100)),"back":((0,0,.845),5.75,204,3,110,(1400,2100)),
      "left":((0,0,.845),5.75,70,3,110,(1400,2100)),"right":((0,0,.845),5.75,-70,3,110,(1400,2100))}
BIC=re.compile(r"head of biceps brachii\.l$"); BRA=re.compile(r"^Brachialis muscle\.l$")
# pass: camera, selection, look, dim, hide, mirror(reflection), border (x0,y0,x1,y1 in frame, y up) or None, light mode
PASS={"refl":("body",None,"red",False,None,True,(0,0,1,.34),"rest",False)}
for pre,reg in (("",False),("r-",True)):
    for v,cn in (("","body"),("-back","back"),("-left","left"),("-right","right")):
        PASS[f"{pre}rest{v}"]=(cn,None,"red",False,None,False,None,"rest",reg)
        PASS[f"{pre}sel{v}"]=(cn,BIC,"red",True,None,False,None,"sel",reg)
        PASS[f"{pre}mask{v}"]=(cn,BIC,"mask",True,None,False,None,"sel",reg)
        # the part around the lit muscle again at twice the size: the camera comes close to it
        PASS[f"{pre}detail{v}"]=(cn,BIC,"red",True,None,False,"detail","sel",reg)
# the comparison: the limb alone, twice. Once with the right muscle lit, once with the named one and the right one hidden
for v,cn in (("","body"),("-back","back"),("-left","left"),("-right","right")):
    PASS[f"limb-a{v}"]=(cn,BIC,"red",True,None,False,None,"sel","limb")
    PASS[f"limb-a-mask{v}"]=(cn,BIC,"mask",True,None,False,None,"sel","limb")
    PASS[f"limb-b{v}"]=(cn,BRA,"ivory",True,BIC,False,None,"sel","limb")
    PASS[f"limb-b-mask{v}"]=(cn,BRA,"mask",True,BIC,False,None,"sel","limb")
meta={}
for job in JOBS.split(","):
    cn,sel,look,dim,hide,mirror,border,mode,region=PASS[job]
    at,dist,yaw,el,lens,res=CAMS[cn]; A=Vector(at); a=math.radians(yaw); e=math.radians(el)
    dress(sel,look,dim,hide,region); cam.data.lens=lens
    f=lambda ang,d,z:A+Vector((math.sin(a+math.radians(ang))*d,-math.cos(a+math.radians(ang))*d,z))
    pos=A+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist
    cam.data.shift_y=0
    if mirror: aim(cam,(pos.x,pos.y,-pos.z),(A.x,A.y,-A.z)); cam.data.shift_y=.89
    else: aim(cam,pos,A)
    E={"rest":dict(key=130,rimR=230,rimL=120,top=18,fill=7,spot=0),"sel":dict(key=float(os.environ.get("KEY","46")),rimR=180,rimL=105,top=10,fill=float(os.environ.get("FILL","14")),spot=float(os.environ.get("SPOT","7")))}[mode]
    C=dict(key=(1,.93,.86),rimR=(1,.82,.68),rimL=(.82,.88,1),top=(1,.97,.94),fill=(.9,.92,1),spot=(1,.95,.9))
    for n,ang,d,z in (("key",-46,3.0,1.2),("rimR",146,2.4,.5),("rimL",-142,2.4,.4),("top",8,.8,2.4),("fill",52,3.6,0)):
        o=lights[n]; aim(o,f(ang,d,z),A); o.data.energy=E[n]; o.data.color=C[n]
    if sel:
        pts=[o.matrix_world@Vector(c_) for _,o,_ in objs if sel.search(o.name) for c_ in o.bound_box]
        ctr=sum(pts,Vector())/len(pts)
        o=lights["spot"]; sa_=float(os.environ.get("SPOTANG","-38")); d_=Vector((math.sin(a+math.radians(sa_)),-math.cos(a+math.radians(sa_)),float(os.environ.get("SPOTUP",".55")))).normalized()
        rc=bpy.data.collections.get("recv") or bpy.data.collections.new("recv")
        for x in list(rc.objects): rc.objects.unlink(x)
        for _,x,_ in objs:
            if sel.search(x.name): rc.objects.link(x)
        o.light_linking.receiver_collection=rc
        aim(o,ctr+d_*1.7,ctr); o.data.energy=E["spot"]*(float(os.environ.get("IVORY",".45")) if look=="ivory" else 1); o.data.color=C["spot"]; o.data.spread=math.radians(40)
    else: lights["spot"].data.energy=0
    k_=2 if border=="detail" else 1
    sc.render.resolution_x,sc.render.resolution_y=[int(r*SCALE*k_) for r in res]; sc.render.resolution_percentage=100
    bpy.context.window.scene=sc if bpy.context.window else None
    bpy.context.view_layer.update(); sc.view_layers[0].update()
    cam.matrix_world=cam.matrix_basis.copy()
    if border=="detail":
        q_=world_to_camera_view(sc,cam,Vector((.19,0,1.23)))
        border=(max(0,round(q_.x-.31,3)),max(0,round(q_.y-.2,3)),min(1,round(q_.x+.3,3)),min(1,round(q_.y+.2,3)))
    if region and not border:
        pts=[world_to_camera_view(sc,cam,o.matrix_world@Vector(c_)) for _,o,_ in objs if o.name in (LSET if region=="limb" else RSET) for c_ in o.bound_box]
        m_=.012; border=(max(0,round(min(p.x for p in pts)-m_,3)),max(0,round(min(p.y for p in pts)-m_,3)),min(1,round(max(p.x for p in pts)+m_,3)),min(1,round(max(p.y for p in pts)+m_,3)))
    sc.render.use_border=bool(border); sc.render.use_crop_to_border=bool(border)
    if border: sc.render.border_min_x,sc.render.border_min_y,sc.render.border_max_x,sc.render.border_max_y=border
    def box(rx):
        pts=[world_to_camera_view(sc,cam,o.matrix_world@Vector(c_)) for _,o,_ in objs if rx.search(o.name) for c_ in o.bound_box]
        return [round(min(p.x for p in pts),4),round(1-max(p.y for p in pts),4),round(max(p.x for p in pts),4),round(1-min(p.y for p in pts),4)] if pts else None
    def pt(v):
        q=world_to_camera_view(sc,cam,Vector(v)); return [round(q.x,4),round(1-q.y,4)]
    meta[job]=dict(cam=cn,res=res,border=list(border) if border else None,biceps=box(BIC),brachialis=box(BRA),head=pt((0,0,1.708)),floor=pt((0,0,0)),
                   bicepsMid=pt((.19,0,1.23)),brachMid=pt((.21,.02,1.15)))
    ism=look=="mask"
    if ism:
        for o in lights.values(): o.data.energy=0
    bg.inputs[1].default_value=0 if ism else (float(os.environ.get("WORLD",".09")) if mode=="sel" else .035)
    sc.view_settings.view_transform="Standard" if ism else "Khronos PBR Neutral"
    c.samples=8 if ism else SAMPLES
    sc.render.filepath=f"{OUT}/{job}.png"
    bpy.ops.render.render(write_still=True,scene=sc.name); print("done",job,flush=True)
print("META",json.dumps(meta))
open(f"{OUT}/meta-{abs(hash(JOBS))%99999}.json","w").write(json.dumps(meta,indent=1))
